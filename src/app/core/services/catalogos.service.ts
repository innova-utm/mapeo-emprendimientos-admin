import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CantonResponseDto,
  CategoriaCatalogoDto,
  CreateCategoriaAdminDto,
  EstadoCatalogo,
  ProvinciaResponseDto,
  UpdateCategoriaAdminDto,
} from '../models/admin.models';
import { buildParams } from './admin-api.util';

export type TipoCategoriaCatalogo = 'emprendimiento' | 'producto';

/** Catálogos, geografía y administración de categorías. */
@Injectable({ providedIn: 'root' })
export class CatalogosService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  getCategorias(): Observable<CategoriaCatalogoDto[]> {
    return this.http.get<CategoriaCatalogoDto[]>(`${this.api}/catalogos/categorias-emprendimiento`);
  }

  getCategoriasPorTipo(
    tipo: TipoCategoriaCatalogo,
    estado?: EstadoCatalogo,
  ): Observable<CategoriaCatalogoDto[]> {
    const segment = tipo === 'emprendimiento' ? 'categorias-emprendimiento' : 'categorias-producto';
    return this.http.get<CategoriaCatalogoDto[]>(`${this.api}/admin/${segment}`, {
      params: buildParams({ estado }),
    });
  }

  crearCategoria(
    tipo: TipoCategoriaCatalogo,
    body: CreateCategoriaAdminDto,
  ): Observable<CategoriaCatalogoDto> {
    const segment = tipo === 'emprendimiento' ? 'categorias-emprendimiento' : 'categorias-producto';
    return this.http.post<CategoriaCatalogoDto>(`${this.api}/admin/${segment}`, body);
  }

  actualizarCategoria(
    tipo: TipoCategoriaCatalogo,
    id: string,
    body: UpdateCategoriaAdminDto,
  ): Observable<CategoriaCatalogoDto> {
    const segment = tipo === 'emprendimiento' ? 'categorias-emprendimiento' : 'categorias-producto';
    return this.http.patch<CategoriaCatalogoDto>(`${this.api}/admin/${segment}/${id}`, body);
  }

  getProvincias(): Observable<ProvinciaResponseDto[]> {
    return this.http.get<ProvinciaResponseDto[]>(`${this.api}/geografia/provincias`);
  }

  getCantones(provinciaId: string): Observable<CantonResponseDto[]> {
    return this.http.get<CantonResponseDto[]>(
      `${this.api}/geografia/provincias/${provinciaId}/cantones`,
    );
  }
}
