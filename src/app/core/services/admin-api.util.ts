import { HttpErrorResponse, HttpParams } from '@angular/common/http';

/** Construye HttpParams omitiendo valores vacíos/undefined. */
export function buildParams(query: object): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}

/** Extrae un mensaje legible de un error del backend (NestJS: message string | string[]). */
export function extractErrorMessage(error: unknown, fallback = 'Ocurrió un error inesperado.'): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Verifica que el backend esté activo.';
    }
    const message = (error.error as { message?: string | string[] } | null)?.message;
    if (Array.isArray(message) && message.length > 0) {
      return message.join(' · ');
    }
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
    if (error.status === 403) return 'No tienes permisos de administrador para esta acción.';
    if (error.status === 404) return 'El recurso solicitado no existe.';
  }
  return fallback;
}

const guayaquilFormatter = new Intl.DateTimeFormat('es-EC', {
  timeZone: 'America/Guayaquil',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Formatea una fecha ISO en hora de Ecuador (America/Guayaquil). */
export function formatFechaEcuador(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : guayaquilFormatter.format(date);
}

const usdFormatter = new Intl.NumberFormat('es-EC', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formatea un monto numérico en USD (es-EC). */
export function formatUsd(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
  return usdFormatter.format(amount);
}

/** Resuelve rutas relativas de medios (ej. `/uploads/...`) contra el origen de `apiUrl`. */
export function resolveMediaUrl(url: string | null | undefined, apiUrl: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  try {
    const origin = new URL(apiUrl).origin;
    return `${origin}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
  } catch {
    return trimmed;
  }
}
