import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ActualizarEstadoResenaAdminDto,
  PaginatedResenasAdminDto,
  ResenaAdminItemDto,
  ResenasAdminQuery,
} from '../models/admin.models';
import { buildParams } from './admin-api.util';

/** Moderación de reseñas (cumplimiento UGC). */
@Injectable({ providedIn: 'root' })
export class ResenasAdminService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/admin/resenas`;

  list(query: ResenasAdminQuery): Observable<PaginatedResenasAdminDto> {
    return this.http.get<PaginatedResenasAdminDto>(this.base, { params: buildParams(query) });
  }

  actualizarEstado(
    resenaId: string,
    body: ActualizarEstadoResenaAdminDto,
  ): Observable<ResenaAdminItemDto> {
    return this.http.patch<ResenaAdminItemDto>(`${this.base}/${resenaId}/estado`, body);
  }
}
