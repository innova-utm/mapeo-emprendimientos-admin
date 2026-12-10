import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  ESTADO_CATALOGO_CLASS,
  ESTADO_CATALOGO_LABEL,
  ESTADO_EMPRENDIMIENTO_CLASS,
  ESTADO_EMPRENDIMIENTO_LABEL,
  ESTADO_REPORTE_CLASS,
  ESTADO_REPORTE_LABEL,
  EmprendimientoAdminDetalleDto,
  MOTIVO_CLASS,
  MOTIVO_LABEL,
} from '../../core/models/admin.models';
import {
  extractErrorMessage,
  formatFechaEcuador,
  resolveMediaUrl,
} from '../../core/services/admin-api.util';
import { EmprendimientosAdminService } from '../../core/services/emprendimientos-admin.service';

/** Modal nativo <dialog> amplio para inspeccionar la ficha completa de un emprendimiento. */
@Component({
  selector: 'app-emprendimiento-detalle-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="app-dialog app-dialog-lg"
      closedby="any"
      aria-labelledby="emp-detalle-title"
      (close)="onClosed()"
      (click)="onDialogClick($event)"
    >
      <div class="flex max-h-[calc(100dvh-2rem)] flex-col">
        <!-- Encabezado fijo -->
        <header class="flex items-start justify-between gap-4 border-b border-neutral-200 px-5 py-4 sm:px-6">
          <div class="min-w-0">
            <h1 id="emp-detalle-title" class="truncate text-lg font-semibold text-neutral-900">
              {{ detalle()?.nombre ?? previewNombre() ?? 'Detalle del emprendimiento' }}
            </h1>
            @if (detalle(); as d) {
              <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                <span class="font-mono">{{ d.slug }}</span>
                <span aria-hidden="true">·</span>
                <span class="inline-flex rounded-full bg-primary-50 px-2 py-0.5 font-medium text-primary-800 ring-1 ring-primary-600/20 ring-inset">
                  {{ d.categoria.nombre }}
                </span>
                <span
                  class="inline-flex rounded-full px-2 py-0.5 font-medium ring-1 ring-inset"
                  [class]="empClass[d.estado]"
                >
                  {{ empLabel[d.estado] }}
                </span>
              </div>
            }
          </div>
          <button
            type="button"
            id="emp-detalle-close-top"
            autofocus
            (click)="dialog.close()"
            aria-label="Cerrar detalle del emprendimiento"
            class="shrink-0 rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <!-- Cuerpo desplazable -->
        <div class="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6" aria-live="polite">
          @if (loading()) {
            <div class="space-y-4" aria-busy="true" aria-label="Cargando ficha del emprendimiento">
              <div class="grid gap-3 sm:grid-cols-3">
                <div class="h-20 animate-pulse rounded-lg bg-neutral-200"></div>
                <div class="h-20 animate-pulse rounded-lg bg-neutral-200"></div>
                <div class="h-20 animate-pulse rounded-lg bg-neutral-200"></div>
              </div>
              <div class="grid gap-4 md:grid-cols-2">
                <div class="h-36 animate-pulse rounded-lg bg-neutral-200"></div>
                <div class="h-36 animate-pulse rounded-lg bg-neutral-200"></div>
              </div>
              <div class="h-32 animate-pulse rounded-lg bg-neutral-200"></div>
            </div>
          } @else if (error(); as err) {
            <div role="alert" class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {{ err }}
              <button type="button" (click)="reload()" class="ml-2 font-medium underline">
                Reintentar
              </button>
            </div>
          } @else if (detalle(); as d) {
            <!-- Métricas rápidas -->
            <div class="grid gap-3 sm:grid-cols-3">
              <div class="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5">
                <p class="text-xs font-medium text-neutral-500">Productos</p>
                <p class="mt-1 text-xl font-semibold text-neutral-900">{{ d.conteoProductos.total }}</p>
                <p class="mt-0.5 text-xs text-neutral-600">
                  <span class="font-medium text-emerald-700">{{ d.conteoProductos.activos }} activos</span>
                  ·
                  <span class="text-neutral-500">{{ d.conteoProductos.inactivos }} inactivos</span>
                </p>
              </div>
              <div class="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5">
                <p class="text-xs font-medium text-neutral-500">Calificación promedio</p>
                <p class="mt-1 flex items-center gap-1.5 text-xl font-semibold text-neutral-900">
                  <span class="text-amber-500" aria-hidden="true">★</span>
                  <span>{{ d.totalResenas > 0 ? d.calificacionPromedio.toFixed(2) : '—' }}</span>
                </p>
                <p class="mt-0.5 text-xs text-neutral-600">
                  {{ d.totalResenas }} {{ d.totalResenas === 1 ? 'reseña activa' : 'reseñas activas' }}
                </p>
              </div>
              <div class="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5">
                <p class="text-xs font-medium text-neutral-500">Últimos reportes</p>
                <p class="mt-1 text-xl font-semibold text-neutral-900">{{ d.ultimosReportes.length }}</p>
                <p class="mt-0.5 text-xs text-neutral-600">
                  Creado: {{ fecha(d.fechaCreacion) }}
                </p>
              </div>
            </div>

            <!-- Datos comerciales y Titular -->
            <div class="grid gap-4 md:grid-cols-2">
              <section class="rounded-xl border border-neutral-200 p-4">
                <h2 class="text-sm font-semibold text-neutral-900">Datos comerciales</h2>
                <dl class="mt-3 space-y-2 text-sm">
                  <div class="flex justify-between gap-2">
                    <dt class="text-neutral-500">WhatsApp</dt>
                    <dd class="font-mono text-xs text-neutral-900">{{ d.telefonoWhatsapp }}</dd>
                  </div>
                  <div class="flex justify-between gap-2">
                    <dt class="text-neutral-500">Creado</dt>
                    <dd class="text-neutral-800">{{ fecha(d.fechaCreacion) }}</dd>
                  </div>
                  @if (d.fechaActualizacion) {
                    <div class="flex justify-between gap-2">
                      <dt class="text-neutral-500">Actualizado</dt>
                      <dd class="text-neutral-800">{{ fecha(d.fechaActualizacion) }}</dd>
                    </div>
                  }
                </dl>
                @if (d.descripcion) {
                  <div class="mt-3 border-t border-neutral-100 pt-3">
                    <p class="text-xs font-medium text-neutral-500">Descripción</p>
                    <p class="mt-1 text-sm whitespace-pre-line text-neutral-700">{{ d.descripcion }}</p>
                  </div>
                }
                @if (d.historia) {
                  <div class="mt-3 border-t border-neutral-100 pt-3">
                    <p class="text-xs font-medium text-neutral-500">Historia</p>
                    <p class="mt-1 text-sm whitespace-pre-line text-neutral-700">{{ d.historia }}</p>
                  </div>
                }
              </section>

              <section class="rounded-xl border border-neutral-200 p-4">
                <div class="flex items-center justify-between gap-2">
                  <h2 class="text-sm font-semibold text-neutral-900">Titular</h2>
                  <span
                    class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset"
                    [class]="empClass[d.titular.estado]"
                  >
                    {{ empLabel[d.titular.estado] }}
                  </span>
                </div>
                <dl class="mt-3 space-y-2 text-sm">
                  <div class="flex justify-between gap-2">
                    <dt class="text-neutral-500">Nombre</dt>
                    <dd class="font-medium text-neutral-900">{{ d.titular.nombreCompleto }}</dd>
                  </div>
                  <div class="flex justify-between gap-2">
                    <dt class="text-neutral-500">Teléfono</dt>
                    <dd class="font-mono text-xs text-neutral-900">{{ d.titular.telefono }}</dd>
                  </div>
                  <div class="flex justify-between gap-2">
                    <dt class="text-neutral-500">Correo</dt>
                    <dd class="break-all text-neutral-800">{{ d.titular.correo || 'Sin correo registrado' }}</dd>
                  </div>
                </dl>

                <!-- Redes sociales -->
                <div class="mt-4 border-t border-neutral-100 pt-3">
                  <h3 class="text-xs font-medium text-neutral-500">Redes sociales</h3>
                  @if (d.redesSociales.length === 0) {
                    <p class="mt-1 text-xs text-neutral-500">Sin redes sociales registradas.</p>
                  } @else {
                    <ul class="mt-2 flex flex-wrap gap-2">
                      @for (red of d.redesSociales; track red.id) {
                        <li>
                          <a
                            [href]="red.url"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="inline-flex items-center gap-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary-50"
                          >
                            <span class="capitalize">{{ red.plataforma }}</span>
                            <span aria-hidden="true">↗</span>
                          </a>
                        </li>
                      }
                    </ul>
                  }
                </div>
              </section>
            </div>

            <!-- Galería de imágenes -->
            <section class="space-y-2.5">
              <h2 class="text-sm font-semibold text-neutral-900">
                Galería de imágenes ({{ d.imagenes.length }})
              </h2>
              @if (d.imagenes.length === 0) {
                <p class="rounded-lg border border-dashed border-neutral-300 p-4 text-center text-xs text-neutral-500">
                  Este emprendimiento no tiene imágenes cargadas.
                </p>
              } @else {
                <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  @for (img of d.imagenes; track img.id) {
                    <a
                      [href]="mediaUrl(img.url)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="group relative block overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100"
                    >
                      <img
                        [src]="mediaUrl(img.url)"
                        [alt]="'Imagen de ' + d.nombre"
                        loading="lazy"
                        class="aspect-4/3 w-full object-cover transition-transform group-hover:scale-105"
                      />
                      @if (img.esPrincipal) {
                        <span class="absolute top-1.5 left-1.5 rounded bg-primary/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          Principal
                        </span>
                      }
                    </a>
                  }
                </div>
              }
            </section>

            <!-- Sucursales / Ubicaciones -->
            <section class="space-y-2.5">
              <h2 class="text-sm font-semibold text-neutral-900">
                Sucursales y ubicaciones ({{ d.ubicaciones.length }})
              </h2>
              @if (d.ubicaciones.length === 0) {
                <p class="rounded-lg border border-dashed border-neutral-300 p-4 text-center text-xs text-neutral-500">
                  Sin ubicaciones registradas.
                </p>
              } @else {
                <div class="grid gap-3 md:grid-cols-2">
                  @for (u of d.ubicaciones; track u.id) {
                    <article class="rounded-xl border border-neutral-200 p-3.5 text-sm">
                      <div class="flex items-start justify-between gap-2">
                        <p class="font-medium text-neutral-900">
                          {{ u.nombreSucursal || 'Ubicación principal' }}
                        </p>
                        <span
                          class="inline-flex shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset"
                          [class]="catalogoClass[u.estado]"
                        >
                          {{ catalogoLabel[u.estado] }}
                        </span>
                      </div>
                      <p class="mt-1 text-xs text-neutral-500">
                        {{ u.provincia.nombre }} · {{ u.canton.nombre }}
                        @if (u.parroquia) {
                          · {{ u.parroquia.nombre }}
                        }
                      </p>
                      <p class="mt-2 text-neutral-800">{{ u.direccion }}</p>
                      @if (u.referencia) {
                        <p class="mt-0.5 text-xs text-neutral-600">Ref.: {{ u.referencia }}</p>
                      }
                      @if (u.horarioTexto) {
                        <p class="mt-1.5 text-xs text-neutral-700">
                          <span class="font-medium">Horario:</span> {{ u.horarioTexto }}
                        </p>
                      }
                      <div class="mt-2.5 flex items-center justify-between gap-2 border-t border-neutral-100 pt-2">
                        <span class="font-mono text-[11px] text-neutral-500">
                          {{ u.latitud }}, {{ u.longitud }}
                        </span>
                        <a
                          [href]="googleMapsUrl(u.latitud, u.longitud)"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="inline-flex items-center gap-1 text-xs font-medium text-primary underline hover:text-primary-700"
                        >
                          Google Maps ↗
                        </a>
                      </div>
                    </article>
                  }
                </div>
              }
            </section>

            <!-- Últimos reportes recibidos -->
            <section class="space-y-2.5">
              <h2 class="text-sm font-semibold text-neutral-900">
                Últimos reportes recibidos ({{ d.ultimosReportes.length }})
              </h2>
              @if (d.ultimosReportes.length === 0) {
                <p class="rounded-lg border border-dashed border-neutral-300 p-4 text-center text-xs text-neutral-500">
                  No se registran reportes recientes para este emprendimiento.
                </p>
              } @else {
                <ul class="divide-y divide-neutral-200 rounded-xl border border-neutral-200">
                  @for (rep of d.ultimosReportes; track rep.id) {
                    <li class="space-y-1.5 p-3.5 text-sm">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span
                            class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset"
                            [class]="motivoClass[rep.motivo]"
                          >
                            {{ motivoLabel[rep.motivo] }}
                          </span>
                          <span
                            class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset"
                            [class]="reporteClass[rep.estado]"
                          >
                            {{ reporteLabel[rep.estado] }}
                          </span>
                        </div>
                        <span class="text-xs text-neutral-500">{{ fecha(rep.fechaCreacion) }}</span>
                      </div>
                      <p class="text-xs text-neutral-500">Reportado por: {{ rep.reportadoPorNombre }}</p>
                      <p class="text-neutral-700 whitespace-pre-line">{{ rep.descripcion }}</p>
                      @if (rep.resolucion) {
                        <p class="rounded bg-neutral-50 px-2.5 py-1.5 text-xs text-neutral-600">
                          <span class="font-medium">Resolución:</span> {{ rep.resolucion }}
                        </p>
                      }
                    </li>
                  }
                </ul>
              }
            </section>
          }
        </div>

        <!-- Pie fijo -->
        <footer class="flex justify-end border-t border-neutral-200 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            (click)="dialog.close()"
            class="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Cerrar
          </button>
        </footer>
      </div>
    </dialog>
  `,
})
export class EmprendimientoDetalleDialogComponent {
  private readonly injector = inject(Injector);
  private readonly api = inject(EmprendimientosAdminService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly empLabel = ESTADO_EMPRENDIMIENTO_LABEL;
  protected readonly empClass = ESTADO_EMPRENDIMIENTO_CLASS;
  protected readonly catalogoLabel = ESTADO_CATALOGO_LABEL;
  protected readonly catalogoClass = ESTADO_CATALOGO_CLASS;
  protected readonly motivoLabel = MOTIVO_LABEL;
  protected readonly motivoClass = MOTIVO_CLASS;
  protected readonly reporteLabel = ESTADO_REPORTE_LABEL;
  protected readonly reporteClass = ESTADO_REPORTE_CLASS;
  protected readonly fecha = formatFechaEcuador;

  private readonly currentId = signal<string | null>(null);
  protected readonly previewNombre = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly detalle = signal<EmprendimientoAdminDetalleDto | null>(null);

  open(emprendimientoId: string, nombrePreview?: string): void {
    this.currentId.set(emprendimientoId);
    this.previewNombre.set(nombrePreview ?? null);
    this.detalle.set(null);
    this.error.set(null);

    const dlg = this.dialog().nativeElement;
    dlg.returnValue = '';
    if (!dlg.open) {
      dlg.showModal();
    }
    afterNextRender(
      () => dlg.querySelector<HTMLElement>('#emp-detalle-close-top')?.focus(),
      { injector: this.injector },
    );
    this.fetchDetalle(emprendimientoId);
  }

  protected reload(): void {
    const id = this.currentId();
    if (id) this.fetchDetalle(id);
  }

  protected mediaUrl(url: string): string {
    return resolveMediaUrl(url, environment.apiUrl);
  }

  protected googleMapsUrl(lat: number, lng: number): string {
    return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
  }

  protected onClosed(): void {
    this.dialog().nativeElement.returnValue = '';
    this.currentId.set(null);
    this.previewNombre.set(null);
    this.detalle.set(null);
    this.error.set(null);
    this.loading.set(false);
  }

  protected onDialogClick(event: MouseEvent): void {
    const dlg = this.dialog().nativeElement;
    if ('closedBy' in HTMLDialogElement.prototype || event.target !== dlg) return;
    const r = dlg.getBoundingClientRect();
    const inside =
      r.top <= event.clientY &&
      event.clientY <= r.bottom &&
      r.left <= event.clientX &&
      event.clientX <= r.right;
    if (!inside) dlg.close();
  }

  private fetchDetalle(id: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getEmprendimientoDetalle(id).subscribe({
      next: (res) => {
        if (this.currentId() !== id) return;
        this.detalle.set(res);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        if (this.currentId() !== id) return;
        this.error.set(extractErrorMessage(err, 'No se pudo cargar el detalle del emprendimiento.'));
        this.loading.set(false);
      },
    });
  }
}
