import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../auth.service';

interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-container">
      <!-- Header -->
      <header class="admin-header">
        <div class="header-content">
          <img src="/assets/logo.png" alt="SNDP AGIL" class="logo" 
               onerror="this.src='/assets/logo-test.svg'">
          <h1>👥 Administration des Utilisateurs</h1>
          <div class="header-actions">
            <span class="admin-welcome">👨‍💼 {{ currentUser?.first_name }} {{ currentUser?.last_name }}</span>
            <button class="btn-dashboard" (click)="goToDashboard()">
              📊 Retour Dashboard
            </button>
            <button class="btn-logout" (click)="logout()">
              🚪 Déconnexion
            </button>
          </div>
        </div>
      </header>

      <!-- Actions rapides -->
      <div class="quick-actions">
        <button class="btn-primary" (click)="refreshUsers()">
          🔄 Actualiser la liste
        </button>
        <div class="stats">
          <span class="stat-item">
            👥 Total: <strong>{{ users.length }}</strong>
          </span>
          <span class="stat-item">
            ✅ Actifs: <strong>{{ activeUsersCount }}</strong>
          </span>
        </div>
      </div>

      <!-- Formulaire d'ajout d'utilisateur -->
      <div class="add-user-section">
        <h3>➕ Ajouter un nouvel utilisateur</h3>
        <form (ngSubmit)="createUser()" class="user-form">
          <input 
            type="text" 
            [(ngModel)]="userForm.first_name" 
            placeholder="Prénom" 
            name="first_name" 
            required>
          <input 
            type="text" 
            [(ngModel)]="userForm.last_name" 
            placeholder="Nom" 
            name="last_name" 
            required>
          <input 
            type="email" 
            [(ngModel)]="userForm.email" 
            placeholder="Email" 
            name="email" 
            required>
          <input 
            type="password" 
            [(ngModel)]="userForm.password" 
            placeholder="Mot de passe" 
            name="password" 
            required>
          <select [(ngModel)]="userForm.role" name="role">
            <option value="user">Utilisateur</option>
            <option value="admin">Administrateur</option>
          </select>
          <button type="submit" class="btn-create">Créer utilisateur</button>
        </form>
      </div>
      
      <!-- Liste des utilisateurs -->
      <div class="users-section">
        <h3>📋 Liste des utilisateurs</h3>
        
        <div *ngIf="users.length === 0" class="no-users">
          Aucun utilisateur trouvé.
        </div>
        
        <div *ngFor="let user of users" class="user-card">
          <div class="user-info">
            <h4>{{ user.first_name }} {{ user.last_name }}</h4>
            <p>{{ user.email }}</p>
            <span class="role" [class.admin]="user.role === 'admin'">{{ user.role }}</span>
            <span class="status" [class.active]="user.is_active">
              {{ user.is_active ? 'Actif' : 'Inactif' }}
            </span>
          </div>
          <div class="user-actions">
            <button (click)="deleteUser(user.id)" class="btn-delete">🗑️ Supprimer</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .admin-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }

    .admin-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 30px;
    }

    .header-content {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .logo {
      height: 40px;
      margin-right: 15px;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 15px;
    }

    .btn-dashboard, .btn-logout {
      padding: 10px 20px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 500;
    }

    .btn-dashboard {
      background: rgba(255,255,255,0.2);
      color: white;
    }

    .btn-logout {
      background: #ff4757;
      color: white;
    }

    .quick-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px;
      background: #f8f9fa;
      border-radius: 8px;
      margin-bottom: 20px;
    }

    .btn-primary {
      background: #3742fa;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
    }

    .stats {
      display: flex;
      gap: 20px;
    }

    .stat-item {
      color: #2c3e50;
      font-weight: 500;
    }

    .add-user-section {
      background: white;
      padding: 25px;
      border-radius: 12px;
      margin-bottom: 30px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .user-form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 15px;
      align-items: end;
    }

    .user-form input, .user-form select {
      padding: 12px;
      border: 2px solid #e1e8ed;
      border-radius: 8px;
      font-size: 14px;
    }

    .btn-create {
      background: #2ed573;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
    }

    .users-section {
      background: white;
      border-radius: 12px;
      padding: 25px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }

    .user-card {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px;
      border: 1px solid #e1e8ed;
      border-radius: 8px;
      margin-bottom: 10px;
    }

    .user-info h4 {
      margin: 0 0 5px 0;
      color: #2c3e50;
    }

    .user-info p {
      margin: 5px 0;
      color: #7f8c8d;
    }

    .role {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
      color: white;
      background: #3498db;
    }

    .role.admin {
      background: #e74c3c;
    }

    .status {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
      color: white;
      background: #95a5a6;
      margin-left: 10px;
    }

    .status.active {
      background: #27ae60;
    }

    .btn-delete {
      padding: 8px 16px;
      background: #e74c3c;
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
    }

    .no-users {
      text-align: center;
      color: #7f8c8d;
      padding: 40px;
    }
  `]
})
export class AdminComponent implements OnInit {
  
  users: User[] = [];
  currentUser: any = null;
  
  // Forms
  userForm = { first_name: '', last_name: '', email: '', password: '', role: 'user' };
  
  private apiUrl = 'http://localhost:5000/api';

  constructor(
    private http: HttpClient, 
    private router: Router, 
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    
    if (!this.currentUser || this.currentUser.role !== 'admin') {
      this.router.navigate(['/dashboard']);
      return;
    }
    
    this.refreshUsers();
  }

  get activeUsersCount(): number {
    return this.users.filter(user => user.is_active).length;
  }

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders().set('Authorization', `Bearer ${token}`);
  }

  refreshUsers() {
    this.http.get<any>(`${this.apiUrl}/users`, { headers: this.getHeaders() })
      .subscribe({
        next: (response) => {
          this.users = response.users || response;
        },
        error: (error) => {
          console.error('Erreur chargement utilisateurs:', error);
        }
      });
  }

  createUser() {
    this.http.post<any>(`${this.apiUrl}/users`, this.userForm, { headers: this.getHeaders() })
      .subscribe({
        next: (response) => {
          console.log('✅ Utilisateur créé:', response);
          this.userForm = { first_name: '', last_name: '', email: '', password: '', role: 'user' };
          this.refreshUsers();
          alert('Utilisateur créé avec succès !');
        },
        error: (error) => {
          console.error('❌ Erreur création utilisateur:', error);
          alert('Erreur lors de la création de l\'utilisateur');
        }
      });
  }

  deleteUser(userId: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
      this.http.delete(`${this.apiUrl}/users/${userId}`, { headers: this.getHeaders() })
        .subscribe({
          next: () => {
            console.log('✅ Utilisateur supprimé');
            this.refreshUsers();
            alert('Utilisateur supprimé avec succès !');
          },
          error: (error) => {
            console.error('❌ Erreur suppression utilisateur:', error);
            alert('Erreur lors de la suppression');
          }
        });
    }
  }

  goToDashboard() {
    this.router.navigate(['/dashboard']);
  }

  logout() {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/']);
    });
  }
}
