from datetime import datetime, timedelta
from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np
import pickle
import os
import pandas as pd

app = Flask(__name__)
CORS(app)  # Activation de CORS pour les requêtes cross-origin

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

@app.route('/', methods=['GET'])
def health_check():
    """Point de santé de l'API"""
    return jsonify({
        "status": "API SNDP AGIL active",
        "model_loaded": modelProphet is not None,
        "endpoints": ["/predict", "/health"]
    })

@app.route('/health', methods=['GET'])
def health():
    """Vérification de l'état de l'API"""
    return jsonify({
        "status": "healthy",
        "model_status": "loaded" if modelProphet is not None else "error",
        "timestamp": datetime.now().isoformat()
    })

@app.route('/predict', methods=['POST', 'GET'])
def predict_and_plot():
    """Endpoint principal pour les prédictions Prophet"""
    
    # Vérifier si le modèle est chargé
    if modelProphet is None or forecast_data is None:
        return jsonify({
            "error": "Modèle Prophet non disponible",
            "status": "error"
        }), 500
    
    try:
        if request.method == 'GET':
            # Prédictions par défaut pour 2025-2026 (24 mois)
            forecast_future = forecast_data[forecast_data['ds'] >= '2025-01-01']
            
            if forecast_future.empty:
                return jsonify({
                    "error": "Aucune donnée de prévision disponible pour 2025",
                    "status": "error"
                }), 404
            
            # Prédiction moyenne sur les 2 années
            prediction = forecast_future['yhat'].mean()
            prediction = round(prediction, 2)
            
            # Données détaillées par mois
            monthly_data = []
            for _, row in forecast_future.head(24).iterrows():
                monthly_data.append({
                    "date": row['ds'].strftime('%Y-%m-%d'),
                    "prediction": round(row['yhat'], 2),
                    "lower_bound": round(row['yhat_lower'], 2) if 'yhat_lower' in row else None,
                    "upper_bound": round(row['yhat_upper'], 2) if 'yhat_upper' in row else None
                })
            
            response = {
                "prediction": prediction,
                "period": "24 mois (2025-2026)",
                "monthly_details": monthly_data,
                "status": "success"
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
            periods = data.get('periods', 24)  # Par défaut 24 mois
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
            
            # Filtrer les prédictions selon les paramètres
            forecast_filtered = forecast_data[forecast_data['ds'] >= start_date].head(periods)
            
            if forecast_filtered.empty:
                return jsonify({
                    "error": f"Aucune donnée de prévision disponible à partir de {start_date}",
                    "status": "error"
                }), 404
            
            # Prédiction basée sur la période demandée
            prediction = forecast_filtered['yhat'].mean()
            prediction = round(prediction, 2)
            
            # Données détaillées
            monthly_data = []
            for _, row in forecast_filtered.iterrows():
                monthly_data.append({
                    "date": row['ds'].strftime('%Y-%m-%d'),
                    "prediction": round(row['yhat'], 2),
                    "lower_bound": round(row['yhat_lower'], 2) if 'yhat_lower' in row else None,
                    "upper_bound": round(row['yhat_upper'], 2) if 'yhat_upper' in row else None
                })
            
            response = {
                "prediction": prediction,
                "period": f"{periods} mois à partir de {start_date}",
                "monthly_details": monthly_data,
                "parameters": {
                    "periods": periods,
                    "start_date": start_date
                },
                "status": "success"
            }
            return jsonify(response)
    
    except Exception as e:
        print(f"Erreur dans predict_and_plot: {e}")
        return jsonify({
            "error": f"Erreur interne du serveur: {str(e)}",
            "status": "error"
        }), 500

@app.errorhandler(404)
def not_found(error):
    return jsonify({
        "error": "Endpoint non trouvé",
        "status": "error",
        "available_endpoints": ["/", "/health", "/predict"]
    }), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        "error": "Erreur interne du serveur",
        "status": "error"
    }), 500

if __name__ == '__main__':
    print("🚀 Démarrage de l'API SNDP AGIL Prophet...")
    print("📊 Endpoints disponibles:")
    print("   - GET  / : État de l'API")
    print("   - GET  /health : Vérification santé")
    print("   - GET  /predict : Prédictions par défaut")
    print("   - POST /predict : Prédictions personnalisées")
    print("\n🌐 Serveur accessible sur:")
    print("   - Local: http://localhost:5000")
    print("   - Réseau: http://0.0.0.0:5000")
    print("\n⚠️  Pour Colab: Utilisez ngrok pour exposer l'API publiquement")
    
    app.run(host='0.0.0.0', port=5000, debug=True)
