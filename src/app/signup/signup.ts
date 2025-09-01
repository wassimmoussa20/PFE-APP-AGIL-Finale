import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService, RegisterRequest } from '../auth.service';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="signup-container">
      <div class="signup-card">
        <div class="signup-header">
          <img src="/assets/logo.png" alt="SNDP AGIL" class="logo" 
               onerror="this.src='/assets/logo-test.svg'">
          <h1>Créer un compte</h1>
          <p>Rejoignez la plateforme SNDP AGIL</p>
        </div>

        <form (ngSubmit)="onSubmit()" #signupForm="ngForm" class="signup-form">
          <!-- Prénom -->
          <div class="form-group">
            <label for="firstName">👤 Prénom</label>
            <input 
              type="text" 
              id="firstName" 
              name="firstName" 
              [(ngModel)]="signupData.first_name"
              required 
              minlength="2"
              placeholder="Votre prénom"
              #firstName="ngModel">
            <div *ngIf="firstName.invalid && firstName.touched" class="error-message">
              <span *ngIf="firstName.errors?.['required']">Le prénom est requis</span>
              <span *ngIf="firstName.errors?.['minlength']">Le prénom doit contenir au moins 2 caractères</span>
            </div>
          </div>

          <!-- Nom -->
          <div class="form-group">
            <label for="lastName">👤 Nom</label>
            <input 
              type="text" 
              id="lastName" 
              name="lastName" 
              [(ngModel)]="signupData.last_name"
              required 
              minlength="2"
              placeholder="Votre nom"
              #lastName="ngModel">
            <div *ngIf="lastName.invalid && lastName.touched" class="error-message">
              <span *ngIf="lastName.errors?.['required']">Le nom est requis</span>
              <span *ngIf="lastName.errors?.['minlength']">Le nom doit contenir au moins 2 caractères</span>
            </div>
          </div>

          <!-- Email -->
          <div class="form-group">
            <label for="email">📧 Email</label>
            <input 
              type="email" 
              id="email" 
              name="email" 
              [(ngModel)]="signupData.email"
              required 
              email
              placeholder="votre.email@exemple.com"
              #email="ngModel">
            <div *ngIf="email.invalid && email.touched" class="error-message">
              <span *ngIf="email.errors?.['required']">L'email est requis</span>
              <span *ngIf="email.errors?.['email']">Format d'email invalide</span>
            </div>
          </div>

          <!-- Mot de passe -->
          <div class="form-group">
            <label for="password">🔒 Mot de passe</label>
            <input 
              type="password" 
              id="password" 
              name="password" 
              [(ngModel)]="signupData.password"
              required 
              minlength="3"
              placeholder="••••••••"
              #password="ngModel">
            <div *ngIf="password.invalid && password.touched" class="error-message">
              <span *ngIf="password.errors?.['required']">Le mot de passe est requis</span>
              <span *ngIf="password.errors?.['minlength']">Le mot de passe doit contenir au moins 3 caractères</span>
            </div>
          </div>

          <!-- Confirmation du mot de passe -->
          <div class="form-group">
            <label for="confirmPassword">🔒 Confirmer le mot de passe</label>
            <input 
              type="password" 
              id="confirmPassword" 
              name="confirmPassword" 
              [(ngModel)]="confirmPassword"
              required 
              placeholder="••••••••"
              #confirmPwd="ngModel">
            <div *ngIf="confirmPwd.touched && signupData.password !== confirmPassword" class="error-message">
              <span>Les mots de passe ne correspondent pas</span>
            </div>
          </div>

          <!-- Messages d'erreur globaux -->
          <div *ngIf="errorMessage" class="error-message global-error">
            {{ errorMessage }}
          </div>

          <!-- Message de succès -->
          <div *ngIf="successMessage" class="success-message">
            {{ successMessage }}
          </div>

          <!-- Bouton d'inscription -->
          <button 
            type="submit" 
            class="signup-btn"
            [disabled]="signupForm.invalid || isLoading || signupData.password !== confirmPassword">
            <span *ngIf="isLoading">⏳ Inscription en cours...</span>
            <span *ngIf="!isLoading">✨ Créer mon compte</span>
          </button>
        </form>

        <!-- Lien vers la connexion -->
        <div class="signup-footer">
          <p>Vous avez déjà un compte ? 
            <a routerLink="/login" class="login-link">Se connecter</a>
          </p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .signup-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 20px;
    }

    .signup-card {
      background: white;
      border-radius: 20px;
      padding: 40px;
      box-shadow: 0 15px 35px rgba(0, 0, 0, 0.1);
      max-width: 450px;
      width: 100%;
      animation: slideIn 0.5s ease-out;
    }

    @keyframes slideIn {
      from {
        opacity: 0;
        transform: translateY(-30px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .signup-header {
      text-align: center;
      margin-bottom: 30px;
    }

    .logo {
      width: 80px;
      height: 80px;
      margin-bottom: 20px;
    }

    .signup-header h1 {
      color: #333;
      margin-bottom: 10px;
      font-size: 28px;
      font-weight: 600;
    }

    .signup-header p {
      color: #666;
      margin-bottom: 0;
    }

    .signup-form {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
    }

    .form-group label {
      margin-bottom: 8px;
      font-weight: 500;
      color: #333;
      font-size: 14px;
    }

    .form-group input {
      padding: 12px 16px;
      border: 2px solid #e1e5e9;
      border-radius: 10px;
      font-size: 16px;
      transition: all 0.3s ease;
      outline: none;
    }

    .form-group input:focus {
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }

    .form-group input.ng-invalid.ng-touched {
      border-color: #e74c3c;
    }

    .form-group input.ng-valid.ng-touched {
      border-color: #27ae60;
    }

    .error-message {
      color: #e74c3c;
      font-size: 12px;
      margin-top: 5px;
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .global-error {
      background: #fdf2f2;
      border: 1px solid #e74c3c;
      border-radius: 8px;
      padding: 12px;
      margin: 10px 0;
    }

    .success-message {
      color: #27ae60;
      background: #f2fdf2;
      border: 1px solid #27ae60;
      border-radius: 8px;
      padding: 12px;
      margin: 10px 0;
      text-align: center;
    }

    .signup-btn {
      padding: 14px 24px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 10px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      margin-top: 10px;
    }

    .signup-btn:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
    }

    .signup-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
      transform: none;
    }

    .signup-footer {
      text-align: center;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e1e5e9;
    }

    .login-link {
      color: #667eea;
      text-decoration: none;
      font-weight: 500;
    }

    .login-link:hover {
      text-decoration: underline;
    }

    @media (max-width: 480px) {
      .signup-card {
        padding: 30px 20px;
        margin: 20px 10px;
      }

      .signup-header h1 {
        font-size: 24px;
      }
    }
  `]
})
export class SignupComponent {
  signupData: RegisterRequest = {
    email: '',
    password: '',
    first_name: '',
    last_name: ''
  };

  confirmPassword = '';
  errorMessage = '';
  successMessage = '';
  isLoading = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  onSubmit(): void {
    if (this.signupData.password !== this.confirmPassword) {
      this.errorMessage = 'Les mots de passe ne correspondent pas';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.authService.register(this.signupData).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.successMessage = 'Compte créé avec succès ! Redirection vers la connexion...';
        
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      },
      error: (error) => {
        this.isLoading = false;
        if (error.error && error.error.error) {
          this.errorMessage = error.error.error;
        } else {
          this.errorMessage = 'Une erreur est survenue lors de l\'inscription';
        }
      }
    });
  }
}
