import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ActualizarEstadoUsuarioAdminDto,
  CrearAdministradorDto,
  PaginatedUsuariosAdminDto,
  UsuarioAdminItemDto,
  UsuariosAdminQuery,
} from '../models/admin.models';
import { buildParams } from './admin-api.util';

@Injectable({ providedIn: 'root' })
export class UsuariosAdminService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/admin/usuarios`;

  list(query: UsuariosAdminQuery): Observable<PaginatedUsuariosAdminDto> {
    return this.http.get<PaginatedUsuariosAdminDto>(this.base, {
      params: buildParams(query),
    });
  }

  crearAdministrador(body: CrearAdministradorDto): Observable<UsuarioAdminItemDto> {
    return this.http.post<UsuarioAdminItemDto>(`${this.base}/administradores`, body);
  }

  actualizarEstado(
    usuarioId: string,
    body: ActualizarEstadoUsuarioAdminDto,
  ): Observable<UsuarioAdminItemDto> {
    return this.http.patch<UsuarioAdminItemDto>(`${this.base}/${usuarioId}/estado`, body);
  }
}
