from datetime import datetime, timedelta
from flask import Flask, request, jsonify, make_response
import json
import random

app = Flask(__name__)

# Configuration CORS simple pour permettre les requêtes depuis Angular
@app.after_request
def after_request(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type,Authorization'
    response.headers['Access-Control-Allow-Methods'] = 'GET,PUT,POST,DELETE,OPTIONS'
    return response

# Simulation de données de prédiction (sans Prophet pour l'instant)
def generate_mock_prediction(periods=24, start_date='2025-01-01'):
    """Génère des prédictions simulées pour tester l'API"""
    base_value = 150000
    predictions = []
    
    current_date = datetime.strptime(start_date, '%Y-%m-%d')
    
    for i in range(periods):
        # Variation aléatoire de ±10%
        variation = random.uniform(-0.1, 0.1)
        prediction_value = base_value * (1 + variation)
        
        predictions.append({
            "date": current_date.strftime('%Y-%m-%d'),
            "prediction": round(prediction_value, 2),
            "lower_bound": round(prediction_value * 0.9, 2),
            "upper_bound": round(prediction_value * 1.1, 2)
        })
        
        # Mois suivant
        if current_date.month == 12:
            current_date = current_date.replace(year=current_date.year + 1, month=1)
        else:
            current_date = current_date.replace(month=current_date.month + 1)
    
    return predictions

@app.route('/', methods=['GET'])
def health_check():
    """Point de santé de l'API"""
    return jsonify({
        "status": "API SNDP AGIL active (mode simulation)",
        "model_loaded": True,
        "endpoints": ["/predict", "/health"]
    })

@app.route('/health', methods=['GET'])
def health():
    """Vérification de l'état de l'API"""
    return jsonify({
        "status": "healthy",
        "model_status": "simulation",
        "timestamp": datetime.now().isoformat()
    })

@app.route('/predict', methods=['POST', 'GET'])
def predict_and_plot():
    """Endpoint principal pour les prédictions (mode simulation)"""
    
    try:
        if request.method == 'GET':
            # Prédictions par défaut pour 2025-2026 (24 mois)
            monthly_data = generate_mock_prediction(24, '2025-01-01')
            
            # Prédiction moyenne
            avg_prediction = sum(item['prediction'] for item in monthly_data) / len(monthly_data)
            
            response = {
                "prediction": round(avg_prediction, 2),
                "period": "24 mois (2025-2026)",
                "monthly_details": monthly_data,
                "status": "success",
                "note": "Données simulées pour test"
            }
            return jsonify(response)
        
        elif request.method == 'POST':
            # Récupérer les données envoyées par le client
            data = request.get_json()
            
            if not data:
                return jsonify({
                    "error": "Aucune donnée reçue",
                    "status": "error"
                }), 400
            
            # Extraire les paramètres avec valeurs par défaut
            periods = data.get('periods', 24)
            start_date = data.get('start_date', '2025-01-01')
            
            # Validation des paramètres
            if periods <= 0 or periods > 36:
                return jsonify({
                    "error": "Le nombre de périodes doit être entre 1 et 36",
                    "status": "error"
                }), 400
            
            try:
                datetime.strptime(start_date, '%Y-%m-%d')
            except ValueError:
                return jsonify({
                    "error": "Format de date invalide. Utilisez YYYY-MM-DD",
                    "status": "error"
                }), 400
            
            # Générer les prédictions simulées
            monthly_data = generate_mock_prediction(periods, start_date)
            
            # Prédiction moyenne
            avg_prediction = sum(item['prediction'] for item in monthly_data) / len(monthly_data)
            
            response = {
                "prediction": round(avg_prediction, 2),
                "period": f"{periods} mois à partir de {start_date}",
                "monthly_details": monthly_data,
                "parameters": {
                    "periods": periods,
                    "start_date": start_date
                },
                "status": "success",
                "note": "Données simulées pour test"
            }
            return jsonify(response)
    
    except Exception as e:
        print(f"Erreur dans predict_and_plot: {e}")
        return jsonify({
            "error": f"Erreur interne du serveur: {str(e)}",
            "status": "error"
        }), 500

# =============================================================================
# ENDPOINTS D'AUTHENTIFICATION (simulation)
# =============================================================================

@app.route('/api/auth/login', methods=['POST'])
def login():
    """Endpoint de connexion (simulation)"""
    try:
        data = request.get_json()
        email = data.get('email')
        password = data.get('password')
        
        # Vérification admin simple
        if email == 'admin@sndp.agil' and password == 'admin123':
            # Simulation d'un token JWT
            fake_token = "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhZG1pbkBzbmRwLmFnaWwiLCJyb2xlIjoiYWRtaW4ifQ.fake_signature"
            
            return jsonify({
                "message": "Connexion réussie",
                "access_token": fake_token,
                "refresh_token": fake_token,
                "user": {
                    "id": 1,
                    "email": "admin@sndp.agil",
                    "first_name": "Admin",
                    "last_name": "SNDP",
                    "role": "admin",
                    "is_active": True
                },
                "status": "success"
            })
        else:
            return jsonify({
                "error": "Email ou mot de passe incorrect",
                "status": "error"
            }), 401
            
    except Exception as e:
        return jsonify({
            "error": f"Erreur lors de la connexion: {str(e)}",
            "status": "error"
        }), 500

@app.route('/api/auth/logout', methods=['POST'])
def logout():
    """Endpoint de déconnexion (simulation)"""
    return jsonify({
        "message": "Déconnexion réussie",
        "status": "success"
    })

@app.route('/api/users', methods=['GET'])
def get_users():
    """Endpoint pour récupérer les utilisateurs (simulation)"""
    return jsonify({
        "users": [
            {
                "id": 1,
                "email": "admin@sndp.agil",
                "first_name": "Admin",
                "last_name": "SNDP",
                "role": "admin",
                "is_active": True,
                "created_at": "2025-01-01T00:00:00Z"
            }
        ],
        "total": 1,
        "pages": 1,
        "current_page": 1,
        "status": "success"
    })

@app.route('/api/users', methods=['POST'])
def create_user():
    """Endpoint pour créer un utilisateur (simulation)"""
    try:
        data = request.get_json()
        return jsonify({
            "message": "Utilisateur créé avec succès",
            "user": {
                "id": 2,
                "email": data.get('email', 'test@example.com'),
                "first_name": data.get('first_name', 'Test'),
                "last_name": data.get('last_name', 'User'),
                "role": data.get('role', 'user'),
                "is_active": True
            },
            "status": "success"
        }), 201
    except Exception as e:
        return jsonify({
            "error": f"Erreur lors de la création: {str(e)}",
            "status": "error"
        }), 500

@app.route('/api/users/<int:user_id>', methods=['DELETE'])
def delete_user(user_id):
    """Endpoint pour supprimer un utilisateur (simulation)"""
    return jsonify({
        "message": f"Utilisateur {user_id} supprimé avec succès",
        "status": "success"
    })

@app.errorhandler(404)
def not_found(error):
    return jsonify({
        "error": "Endpoint non trouvé",
        "status": "error",
        "available_endpoints": ["/", "/health", "/predict", "/api/auth/*", "/api/users"]
    }), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        "error": "Erreur interne du serveur",
        "status": "error"
    }), 500

if __name__ == '__main__':
    print("🚀 Démarrage de l'API SNDP AGIL (mode simulation)...")
    print("📊 Endpoints disponibles:")
    print("   - GET  / : État de l'API")
    print("   - GET  /health : Vérification santé")
    print("   - GET  /predict : Prédictions par défaut")
    print("   - POST /predict : Prédictions personnalisées")
    print("   - POST /api/auth/login : Connexion")
    print("   - POST /api/auth/logout : Déconnexion")
    print("   - GET  /api/users : Liste utilisateurs")
    print("   - POST /api/users : Créer utilisateur")
    print("   - DELETE /api/users/<id> : Supprimer utilisateur")
    print("\n🌐 Serveur accessible sur:")
    print("   - Local: http://localhost:5000")
    print("   - Réseau: http://0.0.0.0:5000")
    print("\n👤 Admin par défaut: admin@sndp.agil / admin123")
    print("✅ Cette version fonctionne sans dépendances externes")
    
    app.run(host='0.0.0.0', port=5000, debug=True)
