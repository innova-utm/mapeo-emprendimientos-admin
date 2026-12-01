import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EstadisticasDistribucionDto, EstadisticasResumenDto } from '../models/admin.models';

@Injectable({ providedIn: 'root' })
export class EstadisticasService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/admin/estadisticas`;

  getResumen(): Observable<EstadisticasResumenDto> {
    return this.http.get<EstadisticasResumenDto>(`${this.base}/resumen`);
  }

  getDistribucion(): Observable<EstadisticasDistribucionDto> {
    return this.http.get<EstadisticasDistribucionDto>(`${this.base}/distribucion`);
  }
}
