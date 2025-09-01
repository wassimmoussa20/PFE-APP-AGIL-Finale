import { Routes } from '@angular/router';
import { AuthenticationComponent } from './authentication/authentication';
import { DashboardComponent } from './dashboard/dashboard';
import { LoginComponent } from './login/login';
import { AuthGuard } from './auth-guard';

export const routes: Routes = [
  { path: '', component: AuthenticationComponent },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [AuthGuard] },
  { path: '**', redirectTo: '' }
];
