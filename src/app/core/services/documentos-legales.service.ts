import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateDocumentoLegalAdminDto,
  DocumentoLegalDto,
  UpdateDocumentoLegalAdminDto,
} from '../models/admin.models';

/** Consulta y administración de documentos legales vigentes. */
@Injectable({ providedIn: 'root' })
export class DocumentosLegalesService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  listar(): Observable<DocumentoLegalDto[]> {
    return this.http.get<DocumentoLegalDto[]>(`${this.api}/catalogos/documentos-legales`);
  }

  crear(body: CreateDocumentoLegalAdminDto): Observable<DocumentoLegalDto> {
    return this.http.post<DocumentoLegalDto>(`${this.api}/admin/documentos-legales`, body);
  }

  actualizar(id: string, body: UpdateDocumentoLegalAdminDto): Observable<DocumentoLegalDto> {
    return this.http.patch<DocumentoLegalDto>(`${this.api}/admin/documentos-legales/${id}`, body);
  }
}
