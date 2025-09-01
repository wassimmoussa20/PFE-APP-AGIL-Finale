import { Routes } from '@angular/router';
import { AuthenticationComponent } from './authentication/authentication';
import { DashboardComponent } from './dashboard/dashboard';
import { LoginComponent } from './login/login';
import { AdminComponent } from './admin/admin';

export const routes: Routes = [
  { path: '', component: AuthenticationComponent },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'admin', component: AdminComponent },
  { path: '**', redirectTo: '' }
];
