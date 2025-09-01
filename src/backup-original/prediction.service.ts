import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

export interface PredictionRequest {
  periods?: number;
  start_date?: string;
}

export interface MonthlyDetail {
  date: string;
  prediction: number;
  lower_bound?: number;
  upper_bound?: number;
}

export interface PredictionResponse {
  prediction: number;
  period?: string;
  monthly_details?: MonthlyDetail[];
  parameters?: PredictionRequest;
  status?: string;
  error?: string;
}

export interface ApiHealthResponse {
  status: string;
  model_loaded: boolean;
  endpoints: string[];
}

@Injectable({
  providedIn: 'root'
})
export class PredictionService {
  
  private apiUrl = 'http://localhost:5000'; // API locale qui fonctionne

  constructor(private http: HttpClient) { }

  /**
   * Vérifier l'état de l'API
   */
  checkApiHealth(): Observable<ApiHealthResponse> {
    return this.http.get<ApiHealthResponse>(`${this.apiUrl}/health`)
      .pipe(
        catchError(error => {
          console.error('API non accessible:', error);
          return of({ 
            status: 'error', 
            model_loaded: false, 
            endpoints: [] 
          });
        })
      );
  }

  /**
   * Obtenir la prédiction moyenne sur 2025-2026 (GET)
   */
  getDefaultPrediction(): Observable<PredictionResponse> {
    return this.http.get<PredictionResponse>(`${this.apiUrl}/predict`)
      .pipe(
        catchError(error => {
          console.error('Erreur API:', error);
          return of({ 
            prediction: 150000, 
            period: '24 mois (simulation)',
            status: 'simulation',
            error: 'Connexion à l\'API impossible. Résultat simulé affiché.'
          });
        })
      );
  }

  /**
   * Obtenir une prédiction personnalisée (POST)
   */
  getPrediction(data: PredictionRequest): Observable<PredictionResponse> {
    return this.http.post<PredictionResponse>(`${this.apiUrl}/predict`, data)
      .pipe(
        catchError(error => {
          console.error('Erreur API:', error);
          return of({ 
            prediction: 150000, 
            period: `${data.periods || 24} mois (simulation)`,
            status: 'simulation',
            error: 'Connexion à l\'API impossible. Résultat simulé affiché.',
            parameters: data
          });
        })
      );
  }

  /**
   * Obtenir la prédiction pour un mois spécifique
   */
  getPredictionForMonth(month: string): Observable<PredictionResponse> {
    const startDate = `${month}-01`; // Convertir "2025-01" en "2025-01-01"
    
    const data: PredictionRequest = {
      periods: 1, // Seulement pour ce mois
      start_date: startDate
    };

    return this.getPrediction(data);
  }

  /**
   * Obtenir les mois disponibles pour la prédiction
   */
  getAvailableMonths(): { value: number, label: string }[] {
    return [
      { value: 1, label: '1 mois' },
      { value: 3, label: '3 mois (trimestre)' },
      { value: 6, label: '6 mois (semestre)' },
      { value: 12, label: '12 mois (année)' },
      { value: 18, label: '18 mois' },
      { value: 24, label: '24 mois (2 ans)' },
      { value: 36, label: '36 mois (3 ans)' }
    ];
  }

  /**
   * Formater le montant en dinars tunisiens
   */
  formatAmount(amount: number): string {
    return new Intl.NumberFormat('fr-TN', {
      style: 'currency',
      currency: 'TND',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }

  /**
   * Convertir le montant en millions (pour affichage plus lisible)
   */
  formatAmountInMillions(amount: number): string {
    const millions = amount / 1_000_000;
    return `${millions.toFixed(2)}M TND`;
  }
}
