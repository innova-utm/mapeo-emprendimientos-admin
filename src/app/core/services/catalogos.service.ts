import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CantonResponseDto,
  CategoriaCatalogoDto,
  ProvinciaResponseDto,
} from '../models/admin.models';

/** Catálogos y geografía (solo lectura, para filtros). */
@Injectable({ providedIn: 'root' })
export class CatalogosService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  getCategorias(): Observable<CategoriaCatalogoDto[]> {
    return this.http.get<CategoriaCatalogoDto[]>(`${this.api}/catalogos/categorias-emprendimiento`);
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
