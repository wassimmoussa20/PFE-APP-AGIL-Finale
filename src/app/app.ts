import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterOutlet } from '@angular/router';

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
  selector: 'app-root',
  imports: [CommonModule, FormsModule, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected title = 'CRUD Users - SNDP AGIL';
  
  users: User[] = [];
  currentUser: any = null;
  isLoggedIn = false;
  
  // Forms
  loginForm = { email: '', password: '' };
  signupForm = { email: '', password: '', first_name: '', last_name: '', role: 'user' };
  userForm = { email: '', password: '', first_name: '', last_name: '', role: 'user' };
  
  private apiUrl = 'http://localhost:5000/api';
  private token = '';
  
  constructor(private http: HttpClient) {}
  
  ngOnInit() {
    // Vérification si nous sommes dans un navigateur (pas en SSR)
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      this.token = localStorage.getItem('access_token') || '';
      if (this.token) {
        this.isLoggedIn = true;
        this.loadUsers();
      }
    }
  }
  
  login() {
    this.http.post<any>(`${this.apiUrl}/auth/login`, this.loginForm).subscribe({
      next: (response) => {
        this.token = response.access_token;
        this.currentUser = response.user;
        this.isLoggedIn = true;
        if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
          localStorage.setItem('access_token', this.token);
        }
        this.loadUsers();
        console.log('Connexion réussie');
      },
      error: (error) => {
        console.error('Erreur de connexion:', error);
        alert('Erreur de connexion');
      }
    });
  }
  
  signup() {
    this.http.post<any>(`${this.apiUrl}/auth/register`, this.signupForm).subscribe({
      next: (response) => {
        console.log('Inscription réussie');
        alert('Inscription réussie ! Vous pouvez maintenant vous connecter.');
        this.signupForm = { email: '', password: '', first_name: '', last_name: '', role: 'user' };
      },
      error: (error) => {
        console.error('Erreur d\'inscription:', error);
        alert('Erreur d\'inscription');
      }
    });
  }
  
  logout() {
    this.isLoggedIn = false;
    this.currentUser = null;
    this.token = '';
    this.users = [];
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      localStorage.removeItem('access_token');
    }
  }
  
  private getHeaders() {
    return new HttpHeaders({
      'Authorization': `Bearer ${this.token}`,
      'Content-Type': 'application/json'
    });
  }
  
  loadUsers() {
    if (!this.token) return;
    
    this.http.get<any>(`${this.apiUrl}/users`, { headers: this.getHeaders() }).subscribe({
      next: (response) => {
        this.users = response.users || response;
        console.log('Utilisateurs chargés:', this.users);
      },
      error: (error) => {
        console.error('Erreur chargement utilisateurs:', error);
      }
    });
  }
  
  createUser() {
    if (!this.token) return;
    
    this.http.post<any>(`${this.apiUrl}/users`, this.userForm, { headers: this.getHeaders() }).subscribe({
      next: (response) => {
        console.log('Utilisateur créé');
        this.loadUsers();
        this.userForm = { email: '', password: '', first_name: '', last_name: '', role: 'user' };
      },
      error: (error) => {
        console.error('Erreur création utilisateur:', error);
        alert('Erreur lors de la création');
      }
    });
  }
  
  deleteUser(userId: number) {
    if (!this.token) return;
    
    if (confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
      this.http.delete(`${this.apiUrl}/users/${userId}`, { headers: this.getHeaders() }).subscribe({
        next: () => {
          console.log('Utilisateur supprimé');
          this.loadUsers();
        },
        error: (error) => {
          console.error('Erreur suppression utilisateur:', error);
          alert('Erreur lors de la suppression');
        }
      });
    }
  }
  
  isAdmin(): boolean {
    return this.currentUser?.role === 'admin';
  }
}
