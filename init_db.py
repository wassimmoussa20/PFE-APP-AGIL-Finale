#!/usr/bin/env python3
"""
Script d'initialisation de la base de données
Usage: python init_db.py
"""

from flask import Flask
from config import Config
from models import db, User

def create_app():
    """Créer l'application Flask pour l'initialisation"""
    app = Flask(__name__)
    app.config.from_object(Config)
    db.init_app(app)
    return app

def init_database():
    """Initialiser la base de données avec des données de test"""
    app = create_app()
    
    with app.app_context():
        # Supprimer toutes les tables existantes
        db.drop_all()
        print("🗑️ Tables supprimées")
        
        # Créer toutes les tables
        db.create_all()
        print("🏗️ Tables créées")
        
        # Créer un utilisateur admin par défaut
        admin = User(
            email='admin@sndp.agil',
            password='admin123',
            first_name='Admin',
            last_name='SNDP',
            role='admin'
        )
        db.session.add(admin)
        
        # Créer quelques utilisateurs de test
        users_test = [
            User(
                email='user1@sndp.agil',
                password='user123',
                first_name='Utilisateur',
                last_name='Un',
                role='user'
            ),
            User(
                email='user2@sndp.agil',
                password='user123',
                first_name='Utilisateur',
                last_name='Deux',
                role='user'
            ),
            User(
                email='manager@sndp.agil',
                password='manager123',
                first_name='Manager',
                last_name='SNDP',
                role='user'
            )
        ]
        
        for user in users_test:
            db.session.add(user)
        
        try:
            db.session.commit()
            print("✅ Base de données initialisée avec succès!")
            print("\n👥 Utilisateurs créés:")
            print("   📧 admin@sndp.agil / admin123 (admin)")
            print("   📧 user1@sndp.agil / user123 (user)")
            print("   📧 user2@sndp.agil / user123 (user)")
            print("   📧 manager@sndp.agil / manager123 (user)")
            
        except Exception as e:
            db.session.rollback()
            print(f"❌ Erreur lors de l'initialisation: {e}")

if __name__ == '__main__':
    init_database()
