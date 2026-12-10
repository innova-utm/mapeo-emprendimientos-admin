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

// ── Usuarios y seguridad (Bloque v1.1-A) ────────────────────────────────
export const ROLES_USUARIO = ['consumidor', 'emprendedor', 'administrador'] as const;
export type RolUsuario = (typeof ROLES_USUARIO)[number];

export const ESTADOS_USUARIO = ['activo', 'suspendido', 'inactivo'] as const;
export type EstadoUsuarioAdmin = (typeof ESTADOS_USUARIO)[number];
export type EstadoUsuarioFiltro = EstadoUsuarioAdmin | 'eliminado';
export type EstadoUsuarioOperativo = 'activo' | 'suspendido';

export interface UsuarioAdminItemDto {
  id: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  telefonoVerificado: boolean;
  correo: string | null;
  correoVerificado: boolean;
  estado: EstadoUsuarioAdmin;
  rol: RolUsuario;
  fechaCreacion: string;
  fechaActualizacion: string | null;
}

export type PaginatedUsuariosAdminDto = Paginated<UsuarioAdminItemDto>;

export interface UsuariosAdminQuery {
  page?: number;
  limit?: number;
  rol?: RolUsuario;
  estado?: EstadoUsuarioFiltro;
  q?: string;
}

export interface CrearAdministradorDto {
  /** máx. 100 */
  nombres: string;
  /** máx. 100 */
  apellidos: string;
  /** máx. 255 */
  correo: string;
  /** Teléfono en formato E.164 (ej. +593991112233) */
  telefono: string;
  /** mín. 8, máx. 128 */
  contrasena: string;
}

export interface ActualizarEstadoUsuarioAdminDto {
  estado: EstadoUsuarioOperativo;
}

export interface CambiarContrasenaAdminDto {
  contrasenaActual: string;
  /** mín. 8, máx. 128 */
  nuevaContrasena: string;
}

export interface RecuperarContrasenaAdminDto {
  /** máx. 255 */
  correo: string;
}

export interface RestablecerContrasenaAdminDto {
  /** máx. 255 */
  correo: string;
  /** Código de recuperación de 6 dígitos */
  codigo: string;
  /** mín. 8, máx. 128 */
  nuevaContrasena: string;
}

export interface MensajeAuthDto {
  mensaje: string;
}

export interface VerificacionCorreoSolicitadaDto {
  expiraEnSegundos: number;
  fechaExpiracion: string;
  mensaje: string;
}

export interface ConfirmarCorreoDto {
  /** Código de verificación de 6 dígitos */
  codigo: string;
}

export const ROL_USUARIO_LABEL: Record<RolUsuario, string> = {
  consumidor: 'Consumidor',
  emprendedor: 'Emprendedor',
  administrador: 'Administrador',
};

export const ROL_USUARIO_CLASS: Record<RolUsuario, string> = {
  consumidor: 'bg-neutral-100 text-neutral-700 ring-neutral-500/20',
  emprendedor: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  administrador: 'bg-primary-50 text-primary-800 ring-primary-600/20',
};

export const ESTADO_USUARIO_LABEL: Record<EstadoUsuarioAdmin, string> = {
  activo: 'Activo',
  suspendido: 'Suspendido',
  inactivo: 'Inactivo',
};

export const ESTADO_USUARIO_CLASS: Record<EstadoUsuarioAdmin, string> = {
  activo: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  suspendido: 'bg-red-50 text-red-800 ring-red-600/20',
  inactivo: 'bg-neutral-100 text-neutral-700 ring-neutral-500/20',
};

// ── Control Operativo Admin (Bloque v1.1-B) ─────────────────────────────
export interface DocumentosLegalesAdminQuery {
  estado?: EstadoCatalogo;
  tipo?: string;
}

export interface CategoriaResumenDto {
  id: string;
  nombre: string;
}

export interface TitularEmprendimientoAdminDto {
  id: string;
  nombres: string;
  apellidos: string;
  nombreCompleto: string;
  telefono: string;
  correo: string | null;
  estado: EstadoEmprendimiento;
}

export interface ImagenEmprendimientoResponseDto {
  id: string;
  url: string;
  esPrincipal: boolean;
  fechaCreacion: string;
}

export interface RedSocialResponseDto {
  id: string;
  plataforma: string;
  url: string;
}

export interface TerritorioRefDto {
  id: string;
  nombre: string;
}

export interface UbicacionResumenDto {
  id: string;
  nombreSucursal?: string | null;
  direccion: string;
  referencia?: string | null;
  horarioTexto?: string | null;
  latitud: number;
  longitud: number;
  estado: EstadoCatalogo;
  provincia: TerritorioRefDto;
  canton: TerritorioRefDto;
  parroquia?: TerritorioRefDto | null;
}

export interface ConteoProductosAdminDto {
  activos: number;
  inactivos: number;
  total: number;
}

export interface EmprendimientoAdminDetalleDto {
  id: string;
  nombre: string;
  slug: string;
  descripcion?: string | null;
  historia?: string | null;
  telefonoWhatsapp: string;
  estado: EstadoEmprendimiento;
  categoria: CategoriaResumenDto;
  titular: TitularEmprendimientoAdminDto;
  imagenPrincipal?: string | null;
  imagenes: ImagenEmprendimientoResponseDto[];
  redesSociales: RedSocialResponseDto[];
  ubicaciones: UbicacionResumenDto[];
  conteoProductos: ConteoProductosAdminDto;
  calificacionPromedio: number;
  totalResenas: number;
  ultimosReportes: ReporteAdminResponseDto[];
  fechaCreacion: string;
  fechaActualizacion?: string | null;
}

// ── Pedidos (auditoría admin) ───────────────────────────────────────────
export const ESTADOS_PEDIDO = [
  'nuevo',
  'confirmado',
  'preparando',
  'entregado',
  'cancelado',
] as const;
export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export interface CompradorPedidoAdminDto {
  id: string;
  nombres: string;
  apellidos: string;
  nombreCompleto: string;
  telefono: string;
  correo: string | null;
}

export interface EmprendimientoPedidoAdminDto {
  id: string;
  nombreSnapshot: string;
  whatsappSnapshot: string;
  nombreActual: string;
  slug: string;
  estado: EstadoEmprendimiento;
}

export interface DetallePedidoItemAdminDto {
  id: string;
  presentacionId?: string | null;
  nombreProducto: string;
  nombrePresentacion: string;
  requiereCotizacion: boolean;
  precioUnitario?: number | null;
  cantidad: number;
}

export interface PedidoAdminDetalleDto {
  id: string;
  codigoPedido: string;
  estado: EstadoPedido;
  comprador: CompradorPedidoAdminDto;
  emprendimiento: EmprendimientoPedidoAdminDto;
  notaComprador?: string | null;
  totalReferencial?: number | null;
  tieneItemsPorCotizar: boolean;
  compradorConfirmoRecepcion: boolean;
  fechaConfirmacionComprador?: string | null;
  detalles: DetallePedidoItemAdminDto[];
  fechaCreacion: string;
  fechaActualizacion?: string | null;
}

export const ESTADO_PEDIDO_LABEL: Record<EstadoPedido, string> = {
  nuevo: 'Nuevo',
  confirmado: 'Confirmado',
  preparando: 'Preparando',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

export const ESTADO_PEDIDO_CLASS: Record<EstadoPedido, string> = {
  nuevo: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  confirmado: 'bg-indigo-50 text-indigo-800 ring-indigo-600/20',
  preparando: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  entregado: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  cancelado: 'bg-red-50 text-red-800 ring-red-600/20',
};

// ── Reseñas (moderación UGC) ────────────────────────────────────────────
export interface ResenaAdminItemDto {
  id: string;
  pedidoId: string;
  usuarioId: string;
  autorNombre: string;
  emprendimientoId: string;
  emprendimientoNombre: string;
  valoracion: number;
  comentario?: string | null;
  estado: EstadoCatalogo;
  motivoModeracion?: string | null;
  fechaCreacion: string;
  fechaActualizacion?: string | null;
}

export type PaginatedResenasAdminDto = Paginated<ResenaAdminItemDto>;

export interface ResenasAdminQuery {
  page?: number;
  limit?: number;
  emprendimientoId?: string;
  estado?: EstadoCatalogo;
  calificacion?: number;
}

export interface ActualizarEstadoResenaAdminDto {
  estado: EstadoCatalogo;
  /** máx. 1000 */
  motivo?: string;
}

export const ESTADO_RESENA_LABEL: Record<EstadoCatalogo, string> = {
  activo: 'Activa',
  inactivo: 'Oculta',
};

export const ESTADO_RESENA_CLASS: Record<EstadoCatalogo, string> = {
  activo: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  inactivo: 'bg-red-50 text-red-800 ring-red-600/20',
};
