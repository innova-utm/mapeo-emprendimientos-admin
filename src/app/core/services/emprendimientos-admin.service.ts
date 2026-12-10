import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  EmprendimientoAdminDetalleDto,
  EmprendimientosAdminQuery,
  ModeracionResponseDto,
  ModerarEmprendimientoDto,
  PaginatedEmprendimientosAdminDto,
} from '../models/admin.models';
import { buildParams } from './admin-api.util';

@Injectable({ providedIn: 'root' })
export class EmprendimientosAdminService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/admin/emprendimientos`;

  list(query: EmprendimientosAdminQuery): Observable<PaginatedEmprendimientosAdminDto> {
    return this.http.get<PaginatedEmprendimientosAdminDto>(this.base, {
      params: buildParams(query),
    });
  }

  getEmprendimientoDetalle(emprendimientoId: string): Observable<EmprendimientoAdminDetalleDto> {
    return this.http.get<EmprendimientoAdminDetalleDto>(`${this.base}/${emprendimientoId}`);
  }

  moderar(
    emprendimientoId: string,
    body: ModerarEmprendimientoDto,
  ): Observable<ModeracionResponseDto> {
    return this.http.post<ModeracionResponseDto>(`${this.base}/${emprendimientoId}/moderar`, body);
  }
}
