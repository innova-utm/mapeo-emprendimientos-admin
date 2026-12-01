import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import {
  DistribucionUbicacionItemDto,
  EstadisticasDistribucionDto,
  EstadisticasResumenDto,
} from '../../core/models/admin.models';
import { extractErrorMessage } from '../../core/services/admin-api.util';
import { EstadisticasService } from '../../core/services/estadisticas.service';
import { ToastService } from '../../core/services/toast.service';

interface ProvinciaGrupo {
  provinciaId: string;
  nombre: string;
  total: number;
  cantones: DistribucionUbicacionItemDto[];
}

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="dashboard-title" class="space-y-6">
      <header class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 id="dashboard-title" class="text-2xl font-semibold tracking-tight text-neutral-900">
            Dashboard
          </h1>
          <p class="mt-1 text-sm text-neutral-600">
            Resumen general de indicadores, distribución territorial y actividad de la plataforma.
          </p>
        </div>
        <button
          type="button"
          (click)="load()"
          [disabled]="loading()"
          class="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-60"
        >
          <svg class="h-4 w-4" [class.animate-spin]="loading()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 12a9 9 0 1 1-3-6.7M21 4v5h-5" />
          </svg>
          {{ loading() ? 'Actualizando…' : 'Actualizar datos' }}
        </button>
      </header>

      @if (error(); as err) {
        <div role="alert" class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {{ err }}
        </div>
      }

      @if (loading() && !resumen()) {
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-label="Cargando indicadores">
          @for (i of skeletons; track i) {
            <div class="h-32 animate-pulse rounded-xl bg-neutral-200"></div>
          }
        </div>
        <div class="grid gap-4 lg:grid-cols-2" aria-hidden="true">
          <div class="h-64 animate-pulse rounded-xl bg-neutral-200"></div>
          <div class="h-64 animate-pulse rounded-xl bg-neutral-200"></div>
        </div>
      } @else if (resumen(); as r) {
        <!-- KPIs -->
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article class="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 class="text-sm font-medium text-neutral-500">Emprendimientos</h2>
            <p class="mt-1 text-3xl font-semibold text-neutral-900">{{ r.emprendimientosPorEstado.total }}</p>
            <dl class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              <div class="flex items-center gap-1"><dt class="text-emerald-700">Activos</dt><dd class="font-semibold">{{ r.emprendimientosPorEstado.activo }}</dd></div>
              <div class="flex items-center gap-1"><dt class="text-neutral-500">Inactivos</dt><dd class="font-semibold">{{ r.emprendimientosPorEstado.inactivo }}</dd></div>
              <div class="flex items-center gap-1"><dt class="text-red-700">Suspendidos</dt><dd class="font-semibold">{{ r.emprendimientosPorEstado.suspendido }}</dd></div>
            </dl>
          </article>

          <article class="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 class="text-sm font-medium text-neutral-500">Usuarios</h2>
            <p class="mt-1 text-3xl font-semibold text-neutral-900">{{ r.totalUsuarios }}</p>
            <p class="mt-3 text-xs text-neutral-600">
              <span class="font-semibold">{{ r.usuariosVerificados }}</span> verificados
            </p>
          </article>

          <article class="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 class="text-sm font-medium text-neutral-500">Productos activos</h2>
            <p class="mt-1 text-3xl font-semibold text-neutral-900">{{ r.totalProductosActivos }}</p>
          </article>

          <article class="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 class="text-sm font-medium text-neutral-500">Pedidos</h2>
            <p class="mt-1 text-3xl font-semibold text-neutral-900">{{ r.pedidosPorEstado.total }}</p>
            <dl class="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              <div class="flex justify-between"><dt class="text-neutral-500">Nuevos</dt><dd class="font-semibold">{{ r.pedidosPorEstado.nuevo }}</dd></div>
              <div class="flex justify-between"><dt class="text-neutral-500">Confirmados</dt><dd class="font-semibold">{{ r.pedidosPorEstado.confirmado }}</dd></div>
              <div class="flex justify-between"><dt class="text-neutral-500">Preparando</dt><dd class="font-semibold">{{ r.pedidosPorEstado.preparando }}</dd></div>
              <div class="flex justify-between"><dt class="text-emerald-700">Entregados</dt><dd class="font-semibold">{{ r.pedidosPorEstado.entregado }}</dd></div>
              <div class="flex justify-between"><dt class="text-red-700">Cancelados</dt><dd class="font-semibold">{{ r.pedidosPorEstado.cancelado }}</dd></div>
              <div class="col-span-2 flex justify-between border-t border-neutral-100 pt-1">
                <dt class="text-neutral-500">Entregas confirmadas por comprador</dt>
                <dd class="font-semibold">{{ r.pedidosPorEstado.entregadosConfirmadosPorComprador }}</dd>
              </div>
            </dl>
          </article>
        </div>
      }

      @if (distribucion(); as d) {
        @if (isEmpty(d)) {
          <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-600">
            Aún no hay datos de distribución para mostrar.
          </div>
        } @else {
          <div class="grid gap-4 lg:grid-cols-2">
            <section aria-labelledby="dist-cat" class="rounded-xl border border-neutral-200 bg-white p-5">
              <h2 id="dist-cat" class="text-base font-semibold text-neutral-900">Emprendimientos por categoría</h2>
              @if (d.emprendimientosPorCategoria.length === 0) {
                <p class="mt-3 text-sm text-neutral-500">Sin datos.</p>
              } @else {
                <ul class="mt-4 space-y-3">
                  @for (c of d.emprendimientosPorCategoria; track c.categoriaId) {
                    <li>
                      <div class="flex justify-between text-sm">
                        <span class="text-neutral-700">{{ c.categoriaNombre }}</span>
                        <span class="font-semibold">{{ c.total }}</span>
                      </div>
                      <div class="mt-1 h-2 overflow-hidden rounded-full bg-neutral-100" role="presentation">
                        <div class="h-full rounded-full bg-primary" [style.width.%]="pct(c.total, maxCategoria())"></div>
                      </div>
                    </li>
                  }
                </ul>
              }
            </section>

            <section aria-labelledby="dist-geo" class="rounded-xl border border-neutral-200 bg-white p-5">
              <h2 id="dist-geo" class="text-base font-semibold text-neutral-900">Distribución por provincia / cantón</h2>
              @if (provincias().length === 0) {
                <p class="mt-3 text-sm text-neutral-500">Sin datos.</p>
              } @else {
                <ul class="mt-4 space-y-3">
                  @for (p of provincias(); track p.provinciaId) {
                    <li>
                      <details>
                        <summary class="cursor-pointer list-none">
                          <div class="flex justify-between text-sm">
                            <span class="text-neutral-800">{{ p.nombre }}
                              <span class="text-xs text-neutral-400">({{ p.cantones.length }} cantones)</span>
                            </span>
                            <span class="font-semibold">{{ p.total }}</span>
                          </div>
                          <div class="mt-1 h-2 overflow-hidden rounded-full bg-neutral-100" role="presentation">
                            <div class="h-full rounded-full bg-accent" [style.width.%]="pct(p.total, maxProvincia())"></div>
                          </div>
                        </summary>
                        <ul class="mt-2 space-y-1 border-l-2 border-neutral-100 pl-3 text-xs text-neutral-600">
                          @for (k of p.cantones; track k.cantonId) {
                            <li class="flex justify-between"><span>{{ k.cantonNombre }}</span><span class="font-medium">{{ k.total }}</span></li>
                          }
                        </ul>
                      </details>
                    </li>
                  }
                </ul>
              }
            </section>
          </div>

          <section aria-labelledby="dist-top" class="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 id="dist-top" class="text-base font-semibold text-neutral-900">Top emprendimientos por pedidos entregados</h2>
            @if (d.topEmprendimientosPorPedidosEntregados.length === 0) {
              <p class="mt-3 text-sm text-neutral-500">Aún no hay pedidos entregados.</p>
            } @else {
              <div class="table-wrapper mt-3" tabindex="0" role="region" aria-labelledby="dist-top">
                <table class="text-left text-sm">
                  <thead class="bg-neutral-50 text-xs text-neutral-500 uppercase">
                    <tr>
                      <th scope="col" class="px-3 py-2">#</th>
                      <th scope="col" class="px-3 py-2">Emprendimiento</th>
                      <th scope="col" class="px-3 py-2">Entregados</th>
                      <th scope="col" class="px-3 py-2">Confirmados</th>
                      <th scope="col" class="px-3 py-2">Valoración</th>
                      <th scope="col" class="px-3 py-2">Reseñas</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-neutral-100">
                    @for (t of d.topEmprendimientosPorPedidosEntregados; track t.emprendimientoId; let i = $index) {
                      <tr>
                        <td class="px-3 py-2 text-neutral-500" data-label="Posición">{{ i + 1 }}</td>
                        <th scope="row" class="px-3 py-2 font-medium text-neutral-900">{{ t.nombre }}</th>
                        <td class="px-3 py-2" data-label="Entregados">{{ t.pedidosEntregados }}</td>
                        <td class="px-3 py-2" data-label="Confirmados">{{ t.pedidosConfirmadosPorComprador }}</td>
                        <td class="px-3 py-2" data-label="Valoración">
                          @if (t.promedioValoracion !== null) {
                            <span class="font-semibold text-amber-600">★ {{ t.promedioValoracion.toFixed(2) }}</span>
                          } @else {
                            <span class="text-neutral-400">Sin valoración</span>
                          }
                        </td>
                        <td class="px-3 py-2" data-label="Reseñas">{{ t.totalResenas }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </section>
        }
      } @else if (loading() && resumen()) {
        <div class="h-40 animate-pulse rounded-xl bg-neutral-200" aria-hidden="true"></div>
      }
    </section>
  `,
})
export class DashboardComponent {
  private readonly api = inject(EstadisticasService);
  private readonly toast = inject(ToastService);

  protected readonly skeletons = [1, 2, 3, 4];
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly resumen = signal<EstadisticasResumenDto | null>(null);
  protected readonly distribucion = signal<EstadisticasDistribucionDto | null>(null);

  protected readonly maxCategoria = computed(() =>
    Math.max(1, ...(this.distribucion()?.emprendimientosPorCategoria.map((c) => c.total) ?? [])),
  );

  protected readonly provincias = computed<ProvinciaGrupo[]>(() => {
    const map = new Map<string, ProvinciaGrupo>();
    for (const u of this.distribucion()?.emprendimientosPorUbicacion ?? []) {
      let g = map.get(u.provinciaId);
      if (!g) {
        g = { provinciaId: u.provinciaId, nombre: u.provinciaNombre, total: 0, cantones: [] };
        map.set(u.provinciaId, g);
      }
      g.total += u.total;
      g.cantones.push(u);
    }
    const groups = [...map.values()];
    groups.forEach((g) => g.cantones.sort((a, b) => b.total - a.total));
    return groups.sort((a, b) => b.total - a.total);
  });

  protected readonly maxProvincia = computed(() =>
    Math.max(1, ...this.provincias().map((p) => p.total)),
  );

  constructor() {
    this.load();
  }

  protected pct(value: number, max: number): number {
    return Math.round((value / max) * 100);
  }

  protected isEmpty(d: EstadisticasDistribucionDto): boolean {
    return (
      d.emprendimientosPorCategoria.length === 0 &&
      d.emprendimientosPorUbicacion.length === 0 &&
      d.topEmprendimientosPorPedidosEntregados.length === 0
    );
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({ resumen: this.api.getResumen(), distribucion: this.api.getDistribucion() }).subscribe({
      next: ({ resumen, distribucion }) => {
        this.resumen.set(resumen);
        this.distribucion.set(distribucion);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        const message = extractErrorMessage(err, 'No se pudieron cargar las estadísticas.');
        this.error.set(message);
        this.toast.error(message);
        this.loading.set(false);
      },
    });
  }
}
