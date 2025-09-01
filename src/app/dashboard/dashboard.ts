import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';
import { PredictionService } from '../prediction.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="dashboard-container">
      <!-- Navigation Header -->
      <header class="dashboard-header">
        <div class="header-content">
          <img src="/assets/logo.png" alt="SNDP AGIL" class="logo" onerror="this.src='/assets/logo-test.svg'; console.error('Logo PNG failed, using SVG fallback')">
          <h1>Dashboard Business Intelligence</h1>
          <div class="nav-actions">
            <span class="user-welcome">👋 {{ userEmail }}</span>
            <button *ngIf="isAdmin" class="admin-btn" (click)="goToAdmin()">
              👥 Administration
            </button>
            <button class="logout-btn" (click)="logout()">
              🚪 Déconnexion
            </button>
          </div>
        </div>
      </header>

      <!-- Menu de Navigation -->
      <nav class="dashboard-nav">
        <div class="nav-container">
          <button 
            class="nav-btn" 
            [class.active]="activeSection === 'powerbi'"
            (click)="setActiveSection('powerbi')">
            📊 Dashboards PowerBI
          </button>
          <button 
            class="nav-btn"
            [class.active]="activeSection === 'prediction'"
            (click)="setActiveSection('prediction')">
            🔮 Prédictions
          </button>
          <button 
            class="nav-btn"
            [class.active]="activeSection === 'profile'"
            (click)="setActiveSection('profile')">
            ⚙️ Profil
          </button>
        </div>
      </nav>

      <!-- Contenu Principal -->
      <main class="dashboard-content">
        <!-- Section PowerBI -->
        <div *ngIf="activeSection === 'powerbi'" class="content-section">
          <h2>📊 Dashboards PowerBI Interactifs</h2>
          <div class="powerbi-section">
            <div class="powerbi-embed-container">
              <iframe 
                class="powerbi-iframe"
                src="https://app.powerbi.com/reportEmbed?reportId=65826571-ec46-4d53-bb2d-f77048550e06&autoAuth=true&pageName=ReportSection&config=eyJjbHVzdGVyVXJsIjoiaHR0cHM6Ly9XQUJJLVdFU1QtRVVST1BFLUIubmV0LyJ9"
                frameborder="0" 
                allowFullScreen="true">
              </iframe>
            </div>
            <div class="powerbi-actions">
              <p class="powerbi-description">📈 Dashboard en temps réel intégré | Données actualisées automatiquement</p>
              <button class="action-btn" (click)="openPowerBI()">
                🔗 Ouvrir en Plein Écran
              </button>
            </div>
          </div>
        </div>

        <!-- Section Prédiction -->
        <div *ngIf="activeSection === 'prediction'" class="content-section">
          <h2>🔮 Prédiction du Chiffre d'Affaires</h2>
          <div class="prediction-section">
            <div class="prediction-form">
              <label for="month">Sélectionnez le mois pour la prédiction :</label>
              <input 
                type="month" 
                id="month" 
                [(ngModel)]="selectedMonth"
                class="month-input">
              <button class="predict-btn" (click)="makePrediction()">
                📈 Prédire
              </button>
            </div>
            
            <div *ngIf="predictionResult" class="prediction-result">
              <h3>💰 Résultat de la Prédiction</h3>
              <div class="result-value">
                {{ predictionResult | currency:'TND':'symbol':'1.0-0' }}
              </div>
              <button class="chart-btn" (click)="showChart()">
                📊 Voir le Graphique
              </button>
            </div>
          </div>
        </div>

        <!-- Section Profil -->
        <div *ngIf="activeSection === 'profile'" class="content-section">
          <h2>⚙️ Paramètres du Profil</h2>
          <div class="profile-section">
            <div class="user-info">
              <h3>👤 Informations utilisateur</h3>
              <p><strong>Email :</strong> {{ userEmail || 'Non connecté' }}</p>
              <p><strong>Rôle :</strong> Administrateur BI</p>
              <p><strong>Dernière connexion :</strong> {{ currentDate }}</p>
            </div>
            <div class="account-actions">
              <h3>⚙️ Actions du compte</h3>
              <button class="action-btn" (click)="logout()">
                🔐 Changer de compte
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  `,
  styleUrl: './dashboard.css'
})
export class DashboardComponent {
  activeSection = 'powerbi';
  selectedMonth = '';
  predictionResult: number | null = null;
  userEmail: string | null = null;
  isAdmin = false;
  currentDate: string;

  constructor(
    private authService: AuthService,
    private router: Router,
    private predictionService: PredictionService
  ) {
    // Récupérer l'email de l'utilisateur connecté
    const currentUser = this.authService.getCurrentUser();
    this.userEmail = currentUser?.email || '';
    this.isAdmin = this.authService.isAdmin();
    // Date actuelle formatée
    this.currentDate = new Date().toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  setActiveSection(section: string) {
    this.activeSection = section;
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  openPowerBI() {
    // Ouvrir le dashboard PowerBI dans un nouvel onglet
    window.open('https://app.powerbi.com/groups/me/reports/65826571-ec46-4d53-bb2d-f77048550e06/0190691bc19548850c9c?experience=power-bi', '_blank');
  }

  makePrediction() {
    if (!this.selectedMonth) {
      alert('Veuillez sélectionner un mois');
      return;
    }

    console.log('Prédiction pour le mois:', this.selectedMonth);

    // Appel à votre API Flask réelle
    this.predictionService.getPredictionForMonth(this.selectedMonth).subscribe({
      next: (response) => {
        this.predictionResult = response.prediction;
        console.log('Résultat de la prédiction:', this.predictionResult);
      },
      error: (error) => {
        console.error('Erreur lors de la prédiction:', error);
        // En cas d'erreur, utiliser une prédiction simulée
        const predictions = [
          15000000, 18000000, 22000000, 16000000, 19000000, 
          21000000, 17000000, 20000000, 23000000, 18500000
        ];
        this.predictionResult = predictions[Math.floor(Math.random() * predictions.length)];
        alert('Connexion à l\'API impossible. Résultat simulé affiché.');
      }
    });
  }

  showChart() {
    // Ouvrir l'image prophet.PNG
    window.open('/assets/prophet.PNG', '_blank');
  }

  goToAdmin() {
    this.router.navigate(['/admin']);
  }
}
