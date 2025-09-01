from datetime import datetime, timedelta
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager, jwt_required, create_access_token, create_refresh_token, get_jwt_identity, get_jwt
from flask_migrate import Migrate
import joblib
import numpy as np
import pickle
import os
import pandas as pd

# Imports locaux
from config import Config
from models import db, User

# Création de l'application Flask
app = Flask(__name__)
app.config.from_object(Config)

# Initialisation des extensions
CORS(app)
db.init_app(app)
migrate = Migrate(app, db)
jwt = JWTManager(app)

# Chargement du modèle Prophet
try:
    with open("modelProphet.pkl", 'rb') as f:
        model_data = pickle.load(f)
    
    modelProphet = model_data['model']
    forecast_data = model_data['forecast']
    print("✅ Modèle Prophet chargé avec succès")
except FileNotFoundError:
    print("❌ Erreur: Le fichier modelProphet.pkl n'a pas été trouvé")
    model_data = None
    modelProphet = None
    forecast_data = None
except Exception as e:
    print(f"❌ Erreur lors du chargement du modèle: {e}")
    model_data = None
    modelProphet = None
    forecast_data = None

# Liste noire pour les tokens JWT
blacklisted_tokens = set()

@jwt.token_in_blocklist_loader
def check_if_token_revoked(jwt_header, jwt_payload):
    return jwt_payload['jti'] in blacklisted_tokens

# =============================================================================
# ROUTES D'AUTHENTIFICATION
# =============================================================================

@app.route('/api/auth/register', methods=['POST'])
def register():
    """Inscription d'un nouvel utilisateur"""
    try:
        data = request.get_json()
        
        # Validation des données
        required_fields = ['email', 'password', 'first_name', 'last_name']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'error': f'Le champ {field} est requis'}), 400
        
        # Vérifier si l'utilisateur existe déjà
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'error': 'Un utilisateur avec cet email existe déjà'}), 409
        
        # Créer le nouvel utilisateur
        user = User(
            email=data['email'],
            password=data['password'],
            first_name=data['first_name'],
            last_name=data['last_name'],
            role=data.get('role', 'user')  # Par défaut 'user', sauf si spécifié
        )
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'message': 'Utilisateur créé avec succès',
            'user': user.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Erreur lors de la création: {str(e)}'}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    """Connexion utilisateur"""
    try:
        data = request.get_json()
        
        if not data.get('email') or not data.get('password'):
            return jsonify({'error': 'Email et mot de passe requis'}), 400
        
        user = User.query.filter_by(email=data['email']).first()
        
        if not user or not user.check_password(data['password']):
            return jsonify({'error': 'Email ou mot de passe incorrect'}), 401
        
        if not user.is_active:
            return jsonify({'error': 'Compte désactivé'}), 401
        
        # Mise à jour de la dernière connexion
        user.update_last_login()
        
        # Création des tokens - convertir l'ID en string
        access_token = create_access_token(identity=str(user.id))
        refresh_token = create_refresh_token(identity=str(user.id))
        
        return jsonify({
            'message': 'Connexion réussie',
            'access_token': access_token,
            'refresh_token': refresh_token,
            'user': user.to_dict()
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Erreur lors de la connexion: {str(e)}'}), 500

@app.route('/api/auth/logout', methods=['POST'])
@jwt_required()
def logout():
    """Déconnexion utilisateur"""
    try:
        jti = get_jwt()['jti']
        blacklisted_tokens.add(jti)
        return jsonify({'message': 'Déconnexion réussie'}), 200
    except Exception as e:
        return jsonify({'error': f'Erreur lors de la déconnexion: {str(e)}'}), 500

# =============================================================================
# ROUTES CRUD UTILISATEURS (ADMIN UNIQUEMENT)
# =============================================================================

def admin_required():
    """Décorateur pour vérifier les droits admin"""
    try:
        current_user_id = get_jwt_identity()
        print(f"🔐 ID utilisateur du token: {current_user_id}")
        
        if not current_user_id:
            print("❌ Aucun ID utilisateur dans le token")
            return jsonify({'error': 'Token invalide'}), 422
            
        # Convertir l'ID en entier puisqu'il est stocké comme string dans JWT
        current_user = User.query.get(int(current_user_id))
        print(f"👤 Utilisateur trouvé: {current_user.email if current_user else 'Non trouvé'}")
        
        if not current_user:
            print("❌ Utilisateur non trouvé en base")
            return jsonify({'error': 'Utilisateur non trouvé'}), 422
            
        if current_user.role != 'admin':
            print(f"❌ Rôle insuffisant: {current_user.role}")
            return jsonify({'error': 'Accès administrateur requis'}), 403
        
        print("✅ Accès admin autorisé")
        return None
        
    except Exception as e:
        print(f"💥 Erreur dans admin_required: {str(e)}")
        return jsonify({'error': f'Erreur de vérification: {str(e)}'}), 422

@app.route('/api/users', methods=['GET'])
@jwt_required()
def get_users():
    """Récupérer la liste de tous les utilisateurs (Admin only)"""
    try:
        # Vérification des droits admin
        admin_check = admin_required()
        if admin_check:
            return admin_check
        
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        
        users = User.query.paginate(
            page=page, per_page=per_page, error_out=False
        )
        
        return jsonify({
            'users': [user.to_dict() for user in users.items],
            'total': users.total,
            'pages': users.pages,
            'current_page': page
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Erreur lors de la récupération: {str(e)}'}), 500

@app.route('/api/users/<int:user_id>', methods=['GET'])
@jwt_required()
def get_user(user_id):
    """Récupérer un utilisateur spécifique"""
    try:
        current_user_id = get_jwt_identity()
        current_user = User.query.get(int(current_user_id))
        
        # Admin peut voir tous les utilisateurs, user ne peut voir que son profil
        if current_user.role != 'admin' and int(current_user_id) != user_id:
            return jsonify({'error': 'Accès non autorisé'}), 403
        
        user = User.query.get_or_404(user_id)
        return jsonify({'user': user.to_dict()}), 200
        
    except Exception as e:
        return jsonify({'error': f'Erreur lors de la récupération: {str(e)}'}), 500

@app.route('/api/users', methods=['POST'])
@jwt_required()
def create_user():
    """Créer un nouvel utilisateur (Admin only)"""
    try:
        # Vérification des droits admin
        admin_check = admin_required()
        if admin_check:
            return admin_check
        
        data = request.get_json()
        
        # Validation des données
        required_fields = ['email', 'password', 'first_name', 'last_name']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'error': f'Le champ {field} est requis'}), 400
        
        # Vérifier si l'utilisateur existe déjà
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'error': 'Un utilisateur avec cet email existe déjà'}), 409
        
        # Créer le nouvel utilisateur
        user = User(
            email=data['email'],
            password=data['password'],
            first_name=data['first_name'],
            last_name=data['last_name'],
            role=data.get('role', 'user')
        )
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'message': 'Utilisateur créé avec succès',
            'user': user.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Erreur lors de la création: {str(e)}'}), 500

@app.route('/api/users/<int:user_id>', methods=['PUT'])
@jwt_required()
def update_user(user_id):
    """Mettre à jour un utilisateur"""
    try:
        current_user_id = get_jwt_identity()
        current_user = User.query.get(int(current_user_id))
        
        # Admin peut modifier tous les utilisateurs, user ne peut modifier que son profil
        if current_user.role != 'admin' and int(current_user_id) != user_id:
            return jsonify({'error': 'Accès non autorisé'}), 403
        
        user = User.query.get_or_404(user_id)
        data = request.get_json()
        
        # Mise à jour des champs autorisés
        if 'first_name' in data:
            user.first_name = data['first_name']
        if 'last_name' in data:
            user.last_name = data['last_name']
        if 'email' in data:
            # Vérifier que l'email n'est pas déjà utilisé
            existing_user = User.query.filter_by(email=data['email']).first()
            if existing_user and existing_user.id != user_id:
                return jsonify({'error': 'Cet email est déjà utilisé'}), 409
            user.email = data['email']
        
        # Seul un admin peut modifier le rôle et le statut
        if current_user.role == 'admin':
            if 'role' in data:
                user.role = data['role']
            if 'is_active' in data:
                user.is_active = data['is_active']
        
        # Mise à jour du mot de passe si fourni
        if 'password' in data and data['password']:
            user.set_password(data['password'])
        
        user.updated_at = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'message': 'Utilisateur mis à jour avec succès',
            'user': user.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Erreur lors de la mise à jour: {str(e)}'}), 500

@app.route('/api/users/<int:user_id>', methods=['DELETE'])
@jwt_required()
def delete_user(user_id):
    """Supprimer un utilisateur (Admin only)"""
    try:
        # Vérification des droits admin
        admin_check = admin_required()
        if admin_check:
            return admin_check
        
        user = User.query.get_or_404(user_id)
        
        # Empêcher la suppression de son propre compte
        current_user_id = get_jwt_identity()
        if int(current_user_id) == user_id:
            return jsonify({'error': 'Vous ne pouvez pas supprimer votre propre compte'}), 400
        
        db.session.delete(user)
        db.session.commit()
        
        return jsonify({'message': 'Utilisateur supprimé avec succès'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Erreur lors de la suppression: {str(e)}'}), 500

# =============================================================================
# ROUTES PROPHET (EXISTANTES)
# =============================================================================

@app.route('/', methods=['GET'])
def health_check():
    """Point de santé de l'API"""
    return jsonify({
        "status": "API SNDP AGIL active",
        "model_loaded": modelProphet is not None,
        "endpoints": ["/predict", "/health", "/api/auth/*", "/api/users"]
    })

@app.route('/health', methods=['GET'])
def health():
    """Vérification de l'état de l'API"""
    return jsonify({
        "status": "healthy",
        "model_status": "loaded" if modelProphet is not None else "error",
        "database_status": "connected",
        "timestamp": datetime.now().isoformat()
    })

@app.route('/predict', methods=['POST', 'GET'])
def predict():
    """Prédictions Prophet (route existante conservée)"""
    if modelProphet is None:
        return jsonify({
            "error": "Modèle Prophet non disponible",
            "status": "error"
        }), 500
    
    try:
        if request.method == 'POST':
            data = request.get_json()
            periods = data.get('periods', 12)
            start_date = data.get('start_date')
        else:
            periods = int(request.args.get('periods', 12))
            start_date = request.args.get('start_date')
        
        # Utilisation du modèle Prophet réel
        if start_date:
            start_date = pd.to_datetime(start_date)
        else:
            start_date = pd.Timestamp.now()
        
        # Créer un DataFrame pour les prédictions Prophet
        future_dates = []
        current_date = start_date
        for i in range(periods):
            future_dates.append(current_date)
            current_date = current_date + pd.DateOffset(months=1)
        
        future_df = pd.DataFrame({'ds': future_dates})
        
        # Faire la prédiction avec Prophet
        if modelProphet is not None:
            forecast = modelProphet.predict(future_df)
            # Prendre la moyenne des prédictions
            prediction_value = forecast['yhat'].mean()
            
            # Créer les détails mensuels
            monthly_details = []
            for i, row in forecast.iterrows():
                monthly_details.append({
                    "date": row['ds'].strftime('%Y-%m-%d'),
                    "prediction": round(row['yhat'], 2),
                    "lower_bound": round(row['yhat_lower'], 2),
                    "upper_bound": round(row['yhat_upper'], 2)
                })
        else:
            # Fallback si Prophet n'est pas chargé
            prediction_value = np.random.uniform(1000000, 5000000)
            monthly_details = []
        
        return jsonify({
            "prediction": round(prediction_value, 2),
            "period": f"{periods} mois",
            "start_date": start_date.isoformat(),
            "monthly_details": monthly_details,
            "status": "success",
            "model_used": "Prophet" if modelProphet is not None else "Simulation"
        })
        
    except Exception as e:
        return jsonify({
            "error": f"Erreur lors de la prédiction: {str(e)}",
            "status": "error"
        }), 500

# =============================================================================
# INITIALISATION DE LA BASE DE DONNÉES
# =============================================================================

def create_tables():
    """Créer les tables et un admin par défaut"""
    with app.app_context():
        db.create_all()
        
        # Créer un utilisateur admin par défaut s'il n'existe pas
        admin = User.query.filter_by(email='admin@sndp.agil').first()
        if not admin:
            admin = User(
                email='admin@sndp.agil',
                password='admin123',
                first_name='Admin',
                last_name='SNDP',
                role='admin'
            )
            db.session.add(admin)
            db.session.commit()
            print("✅ Utilisateur admin créé: admin@sndp.agil / admin123")

if __name__ == '__main__':
    # Initialiser les tables au démarrage
    create_tables()
    
    print("🚀 Démarrage de l'API SNDP AGIL avec CRUD utilisateurs...")
    print("📊 Endpoints disponibles:")
    print("   - GET  / : État de l'API")
    print("   - GET  /health : Vérification santé")
    print("   - GET  /predict : Prédictions par défaut")
    print("   - POST /predict : Prédictions personnalisées")
    print("   - POST /api/auth/register : Inscription")
    print("   - POST /api/auth/login : Connexion")
    print("   - POST /api/auth/logout : Déconnexion")
    print("   - GET  /api/users : Liste utilisateurs (Admin)")
    print("   - POST /api/users : Créer utilisateur (Admin)")
    print("   - GET  /api/users/<id> : Voir utilisateur")
    print("   - PUT  /api/users/<id> : Modifier utilisateur")
    print("   - DELETE /api/users/<id> : Supprimer utilisateur (Admin)")
    print("\n🌐 Serveur accessible sur:")
    print("   - Local: http://localhost:5000")
    print("   - Réseau: http://0.0.0.0:5000")
    print("\n👤 Admin par défaut: admin@sndp.agil / admin123")
    
    app.run(host='0.0.0.0', port=5000, debug=True)
