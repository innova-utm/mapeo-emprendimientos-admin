import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ActualizarReporteAdminDto,
  PaginatedReportesAdminDto,
  PedidoAdminDetalleDto,
  ReporteAdminResponseDto,
  ReportesQuery,
} from '../models/admin.models';
import { buildParams } from './admin-api.util';

@Injectable({ providedIn: 'root' })
export class ReportesAdminService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/admin/reportes`;
  private readonly pedidosBase = `${environment.apiUrl}/admin/pedidos`;

  list(query: ReportesQuery): Observable<PaginatedReportesAdminDto> {
    return this.http.get<PaginatedReportesAdminDto>(this.base, { params: buildParams(query) });
  }

  update(reporteId: string, body: ActualizarReporteAdminDto): Observable<ReporteAdminResponseDto> {
    return this.http.patch<ReporteAdminResponseDto>(`${this.base}/${reporteId}`, body);
  }

  getPedidoDetalle(pedidoId: string): Observable<PedidoAdminDetalleDto> {
    return this.http.get<PedidoAdminDetalleDto>(`${this.pedidosBase}/${pedidoId}`);
  }
}
