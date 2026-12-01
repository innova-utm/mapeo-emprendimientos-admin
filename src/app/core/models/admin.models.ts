/**
 * Modelos alineados con docs/openapi.json (Bloque 2: estadísticas, reportes,
 * emprendimientos admin y catálogos/geografía).
 */

// ── Enums ───────────────────────────────────────────────────────────────
export const ESTADOS_REPORTE = ['pendiente', 'en_revision', 'resuelto', 'descartado'] as const;
export type EstadoReporte = (typeof ESTADOS_REPORTE)[number];

export const MOTIVOS_REPORTE = [
  'posible_estafa',
  'producto_enganoso',
  'incumplimiento_pedido',
  'ubicacion_falsa',
  'contenido_inapropiado',
  'otro',
] as const;
export type MotivoReporte = (typeof MOTIVOS_REPORTE)[number];

export const ESTADOS_EMPRENDIMIENTO = ['activo', 'inactivo', 'suspendido'] as const;
export type EstadoEmprendimiento = (typeof ESTADOS_EMPRENDIMIENTO)[number];

export type AccionModeracion = 'advertencia' | 'suspension' | 'reactivacion';

// ── Paginación genérica ─────────────────────────────────────────────────
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ── Estadísticas ────────────────────────────────────────────────────────
export interface EmprendimientosPorEstadoDto {
  activo: number;
  inactivo: number;
  suspendido: number;
  total: number;
}

export interface PedidosPorEstadoDto {
  nuevo: number;
  confirmado: number;
  preparando: number;
  entregado: number;
  cancelado: number;
  total: number;
  entregadosConfirmadosPorComprador: number;
}

export interface EstadisticasResumenDto {
  emprendimientosPorEstado: EmprendimientosPorEstadoDto;
  totalUsuarios: number;
  usuariosVerificados: number;
  totalProductosActivos: number;
  pedidosPorEstado: PedidosPorEstadoDto;
}

export interface DistribucionCategoriaItemDto {
  categoriaId: string;
  categoriaNombre: string;
  total: number;
}

export interface DistribucionUbicacionItemDto {
  provinciaId: string;
  provinciaNombre: string;
  cantonId: string;
  cantonNombre: string;
  total: number;
}

export interface TopEmprendimientoDto {
  emprendimientoId: string;
  nombre: string;
  slug: string;
  pedidosEntregados: number;
  pedidosConfirmadosPorComprador: number;
  promedioValoracion: number | null;
  totalResenas: number;
}

export interface EstadisticasDistribucionDto {
  emprendimientosPorCategoria: DistribucionCategoriaItemDto[];
  emprendimientosPorUbicacion: DistribucionUbicacionItemDto[];
  topEmprendimientosPorPedidosEntregados: TopEmprendimientoDto[];
}

// ── Reportes ────────────────────────────────────────────────────────────
export interface ReporteAdminResponseDto {
  id: string;
  reportadoPor: string;
  reportadoPorNombre: string;
  emprendimientoId: string;
  emprendimientoNombre: string;
  emprendimientoEstado: EstadoEmprendimiento;
  pedidoId: string | null;
  motivo: MotivoReporte;
  descripcion: string;
  estado: EstadoReporte;
  resueltoPor: string | null;
  resolucion: string | null;
  fechaCreacion: string;
  fechaResolucion: string | null;
}

export type PaginatedReportesAdminDto = Paginated<ReporteAdminResponseDto>;

export interface ActualizarReporteAdminDto {
  estado: EstadoReporte;
  /** máx. 2000 */
  resolucion?: string;
}

export interface ReportesQuery {
  page?: number;
  limit?: number;
  estado?: EstadoReporte;
  motivo?: MotivoReporte;
}

// ── Emprendimientos (admin) ─────────────────────────────────────────────
export interface EmprendimientoAdminItemDto {
  id: string;
  usuarioId: string;
  titularNombre: string;
  telefonoWhatsapp: string;
  categoriaId: string;
  categoriaNombre: string;
  nombre: string;
  slug: string;
  estado: EstadoEmprendimiento;
  fechaCreacion: string;
  fechaActualizacion: string | null;
}

export type PaginatedEmprendimientosAdminDto = Paginated<EmprendimientoAdminItemDto>;

export interface EmprendimientosAdminQuery {
  page?: number;
  limit?: number;
  estado?: EstadoEmprendimiento;
  categoriaId?: string;
  provinciaId?: string;
  cantonId?: string;
}

export interface ModerarEmprendimientoDto {
  accion: AccionModeracion;
  /** máx. 2000 */
  motivo: string;
  reporteId?: string;
  cerrarReporte?: boolean;
  /** máx. 2000 */
  resolucionReporte?: string;
}

export interface ModeracionResponseDto {
  id: string;
  emprendimientoId: string;
  administradorId: string;
  reporteId: string | null;
  accion: AccionModeracion;
  motivo: string;
  fechaModeracion: string;
  estadoEmprendimientoActual: EstadoEmprendimiento;
  reporteCerrado: boolean;
}

// ── Catálogos y geografía ───────────────────────────────────────────────
export const ESTADOS_CATALOGO = ['activo', 'inactivo'] as const;
export type EstadoCatalogo = (typeof ESTADOS_CATALOGO)[number];

export interface CategoriaCatalogoDto {
  id: string;
  nombre: string;
  descripcion: string | null;
  estado: EstadoCatalogo;
}

export interface CreateCategoriaAdminDto {
  /** máx. 100 */
  nombre: string;
  /** máx. 500 */
  descripcion?: string;
  estado?: EstadoCatalogo;
}

export interface UpdateCategoriaAdminDto {
  /** máx. 100 */
  nombre?: string;
  /** máx. 500 */
  descripcion?: string | null;
  estado?: EstadoCatalogo;
}

export interface DocumentoLegalDto {
  id: string;
  nombre: string;
  tipo: string;
  version: string;
  contenidoUrl: string;
  estado: EstadoCatalogo;
  fechaPublicacion: string | null;
}

export interface CreateDocumentoLegalAdminDto {
  /** máx. 150 */
  nombre: string;
  /** máx. 50 */
  tipo: string;
  /** máx. 30 */
  version: string;
  contenidoUrl: string;
  estado?: EstadoCatalogo;
  /** ISO 8601 UTC. Si se omite y estado es activo, el backend usa NOW(). */
  fechaPublicacion?: string;
}

export interface UpdateDocumentoLegalAdminDto {
  /** máx. 150 */
  nombre?: string;
  contenidoUrl?: string;
  estado?: EstadoCatalogo;
  fechaPublicacion?: string | null;
}

export interface ProvinciaResponseDto {
  id: string;
  nombre: string;
}

export interface CantonResponseDto {
  id: string;
  provinciaId: string;
  nombre: string;
}

// ── Etiquetas legibles ──────────────────────────────────────────────────
export const MOTIVO_LABEL: Record<MotivoReporte, string> = {
  posible_estafa: 'Posible estafa',
  producto_enganoso: 'Producto engañoso',
  incumplimiento_pedido: 'Incumplimiento de pedido',
  ubicacion_falsa: 'Ubicación falsa',
  contenido_inapropiado: 'Contenido inapropiado',
  otro: 'Otro',
};

export const ESTADO_REPORTE_LABEL: Record<EstadoReporte, string> = {
  pendiente: 'Pendiente',
  en_revision: 'En revisión',
  resuelto: 'Resuelto',
  descartado: 'Descartado',
};

export const ESTADO_EMPRENDIMIENTO_LABEL: Record<EstadoEmprendimiento, string> = {
  activo: 'Activo',
  inactivo: 'Inactivo',
  suspendido: 'Suspendido',
};

export const ACCION_LABEL: Record<AccionModeracion, string> = {
  advertencia: 'Advertencia',
  suspension: 'Suspensión',
  reactivacion: 'Reactivación',
};

// Clases Tailwind (literales completas para que Tailwind las detecte)
export const ESTADO_REPORTE_CLASS: Record<EstadoReporte, string> = {
  pendiente: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  en_revision: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  resuelto: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  descartado: 'bg-neutral-100 text-neutral-700 ring-neutral-500/20',
};

export const MOTIVO_CLASS: Record<MotivoReporte, string> = {
  posible_estafa: 'bg-red-50 text-red-800 ring-red-600/20',
  producto_enganoso: 'bg-orange-50 text-orange-800 ring-orange-600/20',
  incumplimiento_pedido: 'bg-yellow-50 text-yellow-800 ring-yellow-600/20',
  ubicacion_falsa: 'bg-purple-50 text-purple-800 ring-purple-600/20',
  contenido_inapropiado: 'bg-pink-50 text-pink-800 ring-pink-600/20',
  otro: 'bg-neutral-100 text-neutral-700 ring-neutral-500/20',
};

export const ESTADO_EMPRENDIMIENTO_CLASS: Record<EstadoEmprendimiento, string> = {
  activo: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  inactivo: 'bg-neutral-100 text-neutral-700 ring-neutral-500/20',
  suspendido: 'bg-red-50 text-red-800 ring-red-600/20',
};

export const ESTADO_CATALOGO_LABEL: Record<EstadoCatalogo, string> = {
  activo: 'Activo',
  inactivo: 'Inactivo',
};

export const ESTADO_CATALOGO_CLASS: Record<EstadoCatalogo, string> = {
  activo: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  inactivo: 'bg-neutral-100 text-neutral-700 ring-neutral-500/20',
};
