import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateDocumentoLegalAdminDto,
  DocumentoLegalDto,
  DocumentosLegalesAdminQuery,
  UpdateDocumentoLegalAdminDto,
} from '../models/admin.models';
import { buildParams } from './admin-api.util';

/** Consulta y administración de documentos legales vigentes. */
@Injectable({ providedIn: 'root' })
export class DocumentosLegalesService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  listar(query?: DocumentosLegalesAdminQuery): Observable<DocumentoLegalDto[]> {
    return this.http.get<DocumentoLegalDto[]>(`${this.api}/admin/documentos-legales`, {
      params: buildParams(query ?? {}),
    });
  }

  crear(body: CreateDocumentoLegalAdminDto): Observable<DocumentoLegalDto> {
    return this.http.post<DocumentoLegalDto>(`${this.api}/admin/documentos-legales`, body);
  }

  actualizar(id: string, body: UpdateDocumentoLegalAdminDto): Observable<DocumentoLegalDto> {
    return this.http.patch<DocumentoLegalDto>(`${this.api}/admin/documentos-legales/${id}`, body);
  }
}
