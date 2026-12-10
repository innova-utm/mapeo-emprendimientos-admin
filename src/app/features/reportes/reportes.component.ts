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
import {
  ESTADOS_REPORTE,
  ESTADO_EMPRENDIMIENTO_CLASS,
  ESTADO_EMPRENDIMIENTO_LABEL,
  ESTADO_REPORTE_CLASS,
  ESTADO_REPORTE_LABEL,
  EstadoReporte,
  MOTIVOS_REPORTE,
  MOTIVO_CLASS,
  MOTIVO_LABEL,
  MotivoReporte,
  PaginatedReportesAdminDto,
  ReporteAdminResponseDto,
} from '../../core/models/admin.models';
import { extractErrorMessage, formatFechaEcuador } from '../../core/services/admin-api.util';
import { ReportesAdminService } from '../../core/services/reportes-admin.service';
import { ToastService } from '../../core/services/toast.service';
import { PaginationComponent } from '../../shared/pagination/pagination.component';
import { ModeracionDialogComponent } from '../../shared/moderacion/moderacion-dialog.component';
import { PedidoDetalleDialogComponent } from './pedido-detalle-dialog.component';

const LIMIT = 12;
const MAX_RESOLUCION = 2000;

@Component({
  selector: 'app-reportes',
  imports: [PaginationComponent, ModeracionDialogComponent, PedidoDetalleDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="reportes-title" class="space-y-5">
      <header>
        <h1 id="reportes-title" class="text-2xl font-semibold tracking-tight text-neutral-900">
          Bandeja de reportes
        </h1>
        <p class="mt-1 text-sm text-neutral-600">
          Revisa los reportes de la comunidad, resuélvelos o modera el emprendimiento reportado.
        </p>
      </header>

      <form class="flex flex-wrap items-end gap-3" (submit)="$event.preventDefault()">
        <div>
          <label for="f-estado" class="block text-xs font-medium text-neutral-600">Estado</label>
          <select
            id="f-estado"
            (change)="setEstado($any($event.target).value)"
            class="mt-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Todos</option>
            @for (e of estados; track e) {
              <option [value]="e" [selected]="estadoFiltro() === e">{{ estadoLabel[e] }}</option>
            }
          </select>
        </div>
        <div>
          <label for="f-motivo" class="block text-xs font-medium text-neutral-600">Motivo</label>
          <select
            id="f-motivo"
            (change)="setMotivo($any($event.target).value)"
            class="mt-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Todos</option>
            @for (m of motivos; track m) {
              <option [value]="m" [selected]="motivoFiltro() === m">{{ motivoLabel[m] }}</option>
            }
          </select>
        </div>
        <button
          type="button"
          (click)="load()"
          class="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
        >
          Actualizar
        </button>
      </form>

      @if (error(); as err) {
        <div role="alert" class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {{ err }}
          <button type="button" (click)="load()" class="ml-2 font-medium underline">Reintentar</button>
        </div>
      }

      <div aria-live="polite">
        @if (loading()) {
          <div class="space-y-2" aria-busy="true" aria-label="Cargando reportes">
            @for (i of skeletons; track i) {
              <div class="h-14 animate-pulse rounded-lg bg-neutral-200"></div>
            }
          </div>
        } @else if (data(); as d) {
          @if (d.items.length === 0) {
            <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-600">
              No hay reportes que coincidan con los filtros.
            </div>
          } @else {
            <div class="table-wrapper rounded-xl border border-neutral-200 bg-white" tabindex="0" role="region" aria-labelledby="reportes-title">
              <table class="text-left text-sm">
                <caption class="visually-hidden">Listado de reportes</caption>
                <thead class="bg-neutral-50 text-xs text-neutral-500 uppercase">
                  <tr>
                    <th scope="col" class="px-3 py-2.5">Emprendimiento</th>
                    <th scope="col" class="px-3 py-2.5">Fecha (Ecuador)</th>
                    <th scope="col" class="px-3 py-2.5">Motivo</th>
                    <th scope="col" class="px-3 py-2.5">Estado</th>
                    <th scope="col" class="px-3 py-2.5">Detalle</th>
                    <th scope="col" class="px-3 py-2.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-neutral-100">
                  @for (r of d.items; track r.id) {
                    <tr class="align-top">
                      <th scope="row" class="px-3 py-3 font-medium text-neutral-900">
                        {{ r.emprendimientoNombre }}
                        <span class="ml-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset" [class]="empClass[r.emprendimientoEstado]">
                          {{ empLabel[r.emprendimientoEstado] }}
                        </span>
                      </th>
                      <td class="px-3 py-3 whitespace-nowrap text-neutral-600" data-label="Fecha">{{ fecha(r.fechaCreacion) }}</td>
                      <td class="px-3 py-3" data-label="Motivo">
                        <span class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset" [class]="motivoClass[r.motivo]">{{ motivoLabel[r.motivo] }}</span>
                      </td>
                      <td class="px-3 py-3" data-label="Estado">
                        <span class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset" [class]="estadoClass[r.estado]">{{ estadoLabel[r.estado] }}</span>
                      </td>
                      <td class="max-w-xs px-3 py-3 text-neutral-600" data-label="Detalle">
                        <p class="line-clamp-2">{{ r.descripcion }}</p>
                      </td>
                      <td class="px-3 py-3 text-right whitespace-nowrap">
                        <button type="button" (click)="openDetalle(r)" class="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium hover:bg-neutral-50">
                          Ver / resolver
                        </button>
                        @if (puedeModerar(r)) {
                          <button type="button" (click)="moderar(r)" class="ml-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700">
                            Moderar
                          </button>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <app-pagination [page]="d.page" [totalPages]="d.totalPages" [total]="d.total" (pageChange)="goTo($event)" />
          }
        }
      </div>
    </section>

    <!-- Modal: detalle y resolución -->
    <dialog
      #detalleDialog
      class="app-dialog"
      closedby="any"
      aria-labelledby="detalle-title"
      (close)="selected.set(null)"
      (click)="onBackdropClick($event)"
    >
      @if (selected(); as r) {
        <form (submit)="guardar($event)" class="flex flex-col gap-4 p-5 sm:p-6">
          <header>
            <h1 id="detalle-title" class="text-lg font-semibold text-neutral-900">Detalle del reporte</h1>
            <p class="mt-1 text-sm text-neutral-600">
              {{ r.emprendimientoNombre }} · {{ fecha(r.fechaCreacion) }}
            </p>
          </header>

          <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt class="text-neutral-500">Reportado por</dt><dd>{{ r.reportadoPorNombre }}</dd>
            <dt class="text-neutral-500">Motivo</dt>
            <dd><span class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset" [class]="motivoClass[r.motivo]">{{ motivoLabel[r.motivo] }}</span></dd>
            <dt class="text-neutral-500">Emprendimiento</dt>
            <dd><span class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset" [class]="empClass[r.emprendimientoEstado]">{{ empLabel[r.emprendimientoEstado] }}</span></dd>
            @if (r.pedidoId; as pedidoId) {
              <dt class="text-neutral-500">Pedido</dt>
              <dd class="flex flex-wrap items-center gap-2">
                <span class="font-mono text-xs break-all text-neutral-700">{{ pedidoId }}</span>
                <button
                  type="button"
                  (click)="verPedido(pedidoId)"
                  class="rounded-md border border-primary/30 bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary hover:bg-primary-100"
                >
                  Ver pedido
                </button>
              </dd>
            }
            <dt class="text-neutral-500">Descripción</dt>
            <dd class="whitespace-pre-line wrap-anywhere">{{ r.descripcion }}</dd>
            @if (r.fechaResolucion) { <dt class="text-neutral-500">Resuelto</dt><dd>{{ fecha(r.fechaResolucion) }}</dd> }
          </dl>

          <div>
            <label for="rep-estado" class="block text-sm font-medium text-neutral-700">Estado</label>
            <select
              id="rep-estado"
              (change)="nuevoEstado.set($any($event.target).value)"
              class="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
            >
              @for (e of estados; track e) {
                <option [value]="e" [selected]="nuevoEstado() === e">{{ estadoLabel[e] }}</option>
              }
            </select>
          </div>

          <div>
            <label for="rep-resolucion" class="block text-sm font-medium text-neutral-700">
              Resolución <span class="font-normal text-neutral-500">(opcional)</span>
            </label>
            <textarea
              id="rep-resolucion"
              rows="4"
              [maxLength]="maxResolucion"
              [value]="resolucion()"
              (input)="resolucion.set($any($event.target).value)"
              class="mt-1 block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            ></textarea>
            <p class="mt-1 text-right text-xs text-neutral-400">{{ resolucion().length }}/{{ maxResolucion }}</p>
          </div>

          <footer class="flex flex-wrap items-center justify-between gap-2 pt-2">
            @if (puedeModerar(r)) {
              <button type="button" (click)="moderar(r)" class="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50">
                Moderar emprendimiento…
              </button>
            } @else { <span></span> }
            <div class="flex gap-2">
              <button type="button" (click)="detalleDialog.close()" class="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50">
                Cerrar
              </button>
              <button type="submit" [disabled]="saving()" class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                {{ saving() ? 'Guardando…' : 'Guardar' }}
              </button>
            </div>
          </footer>
        </form>
      }
    </dialog>

    <app-moderacion-dialog (moderated)="load()" />
    <app-pedido-detalle-dialog />
  `,
})
export class ReportesComponent {
  private readonly api = inject(ReportesAdminService);
  private readonly toast = inject(ToastService);
  private readonly injector = inject(Injector);
  private readonly detalleDialog = viewChild.required<ElementRef<HTMLDialogElement>>('detalleDialog');
  private readonly moderacion = viewChild.required(ModeracionDialogComponent);
  private readonly pedidoDialog = viewChild.required(PedidoDetalleDialogComponent);

  protected readonly estados = ESTADOS_REPORTE;
  protected readonly motivos = MOTIVOS_REPORTE;
  protected readonly estadoLabel = ESTADO_REPORTE_LABEL;
  protected readonly estadoClass = ESTADO_REPORTE_CLASS;
  protected readonly motivoLabel = MOTIVO_LABEL;
  protected readonly motivoClass = MOTIVO_CLASS;
  protected readonly empLabel = ESTADO_EMPRENDIMIENTO_LABEL;
  protected readonly empClass = ESTADO_EMPRENDIMIENTO_CLASS;
  protected readonly maxResolucion = MAX_RESOLUCION;
  protected readonly skeletons = [1, 2, 3, 4, 5];

  protected readonly estadoFiltro = signal<EstadoReporte | ''>('');
  protected readonly motivoFiltro = signal<MotivoReporte | ''>('');
  protected readonly page = signal(1);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly data = signal<PaginatedReportesAdminDto | null>(null);

  protected readonly selected = signal<ReporteAdminResponseDto | null>(null);
  protected readonly nuevoEstado = signal<EstadoReporte>('pendiente');
  protected readonly resolucion = signal('');
  protected readonly saving = signal(false);

  constructor() {
    this.load();
  }

  protected fecha = formatFechaEcuador;

  protected puedeModerar(r: ReporteAdminResponseDto): boolean {
    return (r.estado === 'pendiente' || r.estado === 'en_revision') && r.emprendimientoEstado !== 'suspendido';
  }

  protected setEstado(value: string): void {
    this.estadoFiltro.set(value as EstadoReporte | '');
    this.page.set(1);
    this.load();
  }

  protected setMotivo(value: string): void {
    this.motivoFiltro.set(value as MotivoReporte | '');
    this.page.set(1);
    this.load();
  }

  protected goTo(page: number): void {
    this.page.set(page);
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .list({
        page: this.page(),
        limit: LIMIT,
        estado: this.estadoFiltro() || undefined,
        motivo: this.motivoFiltro() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.data.set(res);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          const message = extractErrorMessage(err, 'No se pudieron cargar los reportes.');
          this.error.set(message);
          this.toast.error(message);
          this.loading.set(false);
        },
      });
  }

  protected openDetalle(r: ReporteAdminResponseDto): void {
    this.selected.set(r);
    this.nuevoEstado.set(r.estado);
    this.resolucion.set(r.resolucion ?? '');
    this.saving.set(false);
    this.detalleDialog().nativeElement.showModal();
    afterNextRender(
      () => this.detalleDialog().nativeElement.querySelector<HTMLElement>('#rep-estado')?.focus(),
      { injector: this.injector },
    );
  }

  protected onBackdropClick(event: MouseEvent): void {
    const dlg = this.detalleDialog().nativeElement;
    if ('closedBy' in HTMLDialogElement.prototype || event.target !== dlg) return;
    const rect = dlg.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY && event.clientY <= rect.bottom &&
      rect.left <= event.clientX && event.clientX <= rect.right;
    if (!inside) dlg.close();
  }

  protected guardar(event: Event): void {
    event.preventDefault();
    const r = this.selected();
    if (!r || this.saving()) return;
    const resolucion = this.resolucion().trim();
    this.saving.set(true);
    this.api
      .update(r.id, { estado: this.nuevoEstado(), ...(resolucion ? { resolucion } : {}) })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.detalleDialog().nativeElement.close();
          this.toast.success(`Reporte actualizado: ${ESTADO_REPORTE_LABEL[updated.estado]}.`);
          this.load();
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.toast.error(extractErrorMessage(err, 'No se pudo actualizar el reporte.'));
        },
      });
  }

  protected verPedido(pedidoId: string): void {
    this.pedidoDialog().open(pedidoId);
  }

  /** Atajo: moderar el emprendimiento precargando emprendimientoId y reporteId. */
  protected moderar(r: ReporteAdminResponseDto): void {
    if (this.detalleDialog().nativeElement.open) this.detalleDialog().nativeElement.close();
    this.moderacion().open({
      emprendimientoId: r.emprendimientoId,
      emprendimientoNombre: r.emprendimientoNombre,
      acciones: ['suspension', 'advertencia'],
      reporteId: r.id,
    });
  }
}

