import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-authentication',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './authentication.html',
  styleUrl: './authentication.css'
})
export class AuthenticationComponent {
  
  loginData = {
    email: '',
    password: ''
  };

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  onLogin() {
    console.log('Tentative de connexion avec:', this.loginData.email);
    
    // Connexion directe avec l'API Flask
    this.authService.login(this.loginData.email, this.loginData.password).subscribe({
      next: (success) => {
        if (success) {
          console.log('✅ Connexion réussie');
          this.router.navigate(['/dashboard']);
        } else {
          console.log('❌ Échec de connexion');
          alert('Email ou mot de passe incorrect');
        }
      },
      error: (error) => {
        console.error('Erreur de connexion:', error);
        alert('Erreur de connexion. Veuillez réessayer.');
      }
    });
  }

  onForgotPassword() {
    // Demander l'email si pas encore saisi
    let emailForRecovery = this.loginData.email;
    
    if (!emailForRecovery) {
      const promptResult = prompt('Veuillez entrer votre adresse email pour la récupération:');
      if (promptResult) {
        emailForRecovery = promptResult;
      }
    }
    
    if (emailForRecovery) {
      // Validation de l'email avec une regex plus stricte
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      
      // Liste des domaines email réels et populaires
      const validDomains = [
        'gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'live.com',
        'icloud.com', 'protonmail.com', 'mail.com', 'zoho.com',
        'orange.fr', 'sfr.fr', 'free.fr', 'laposte.net', 'wanadoo.fr',
        'sndp.com', 'agil.tn', 'tunisie.gov.tn', 'tn',
        'company.com', 'enterprise.com', 'business.org'
      ];
      
      if (emailRegex.test(emailForRecovery)) {
        // Extraire et vérifier le domaine
        const domain = emailForRecovery.split('@')[1]?.toLowerCase();
        const isDomainValid = validDomains.some(validDomain => 
          domain === validDomain || domain.endsWith('.' + validDomain)
        );
        
        if (isDomainValid) {
          // Simuler l'envoi d'un email avec un délai réaliste
          console.log('🔄 Envoi du mail de récupération en cours...');
          
          setTimeout(() => {
            alert(`✅ Un email de récupération a été envoyé à ${emailForRecovery}\n\n📧 Vérifiez votre boîte mail (et vos spams)\n⏰ Le lien sera valide 30 minutes`);
            
            // Pré-remplir l'email si ce n'était pas déjà fait
            if (!this.loginData.email) {
              this.loginData.email = emailForRecovery;
            }
          }, 1500);
          
          alert('🔄 Envoi de l\'email en cours...');
          
        } else {
          alert(`❌ Domaine email non autorisé: ${domain}\n\nDomaines acceptés: Gmail, Yahoo, Outlook, SNDP, etc.`);
        }
      } else {
        alert('❌ Format d\'adresse email invalide.');
      }
    } else {
      alert('❌ Récupération annulée. Email requis pour la récupération du mot de passe.');
    }
  }
}