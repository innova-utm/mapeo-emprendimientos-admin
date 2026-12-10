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
  DetallePedidoItemAdminDto,
  ESTADO_EMPRENDIMIENTO_CLASS,
  ESTADO_EMPRENDIMIENTO_LABEL,
  ESTADO_PEDIDO_CLASS,
  ESTADO_PEDIDO_LABEL,
  PedidoAdminDetalleDto,
} from '../../core/models/admin.models';
import {
  extractErrorMessage,
  formatFechaEcuador,
  formatUsd,
} from '../../core/services/admin-api.util';
import { ReportesAdminService } from '../../core/services/reportes-admin.service';

/** Modal nativo <dialog> para auditoría de un pedido asociado a un reporte. */
@Component({
  selector: 'app-pedido-detalle-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="app-dialog app-dialog-lg"
      closedby="any"
      aria-labelledby="pedido-detalle-title"
      (close)="onClosed()"
      (click)="onDialogClick($event)"
    >
      <div class="flex max-h-[calc(100dvh-2rem)] flex-col">
        <header class="flex items-start justify-between gap-4 border-b border-neutral-200 px-5 py-4 sm:px-6">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h1 id="pedido-detalle-title" class="font-mono text-lg font-semibold text-neutral-900">
                {{ pedido()?.codigoPedido ?? 'Auditoría de pedido' }}
              </h1>
              @if (pedido(); as p) {
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
                  [class]="pedidoClass[p.estado]"
                >
                  {{ pedidoLabel[p.estado] }}
                </span>
              }
            </div>
            @if (pedido(); as p) {
              <p class="mt-1 text-xs text-neutral-500">
                Creado: {{ fecha(p.fechaCreacion) }} (hora de Ecuador)
                @if (p.fechaActualizacion) {
                  · Actualizado: {{ fecha(p.fechaActualizacion) }}
                }
              </p>
            }
          </div>
          <button
            type="button"
            id="pedido-detalle-close-top"
            autofocus
            (click)="dialog.close()"
            aria-label="Cerrar detalle del pedido"
            class="shrink-0 rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div class="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6" aria-live="polite">
          @if (loading()) {
            <div class="space-y-4" aria-busy="true" aria-label="Cargando detalle del pedido">
              <div class="grid gap-4 md:grid-cols-2">
                <div class="h-32 animate-pulse rounded-lg bg-neutral-200"></div>
                <div class="h-32 animate-pulse rounded-lg bg-neutral-200"></div>
              </div>
              <div class="h-40 animate-pulse rounded-lg bg-neutral-200"></div>
            </div>
          } @else if (error(); as err) {
            <div role="alert" class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {{ err }}
              <button type="button" (click)="reload()" class="ml-2 font-medium underline">
                Reintentar
              </button>
            </div>
          } @else if (pedido(); as p) {
            <!-- Confirmación de recepción -->
            @if (p.compradorConfirmoRecepcion) {
              <div class="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                <strong>Recepción confirmada por el comprador</strong>
                @if (p.fechaConfirmacionComprador) {
                  el {{ fecha(p.fechaConfirmacionComprador) }}
                }
              </div>
            }

            <!-- Comprador y Emprendimiento -->
            <div class="grid gap-4 md:grid-cols-2">
              <section class="rounded-xl border border-neutral-200 p-4">
                <h2 class="text-sm font-semibold text-neutral-900">Comprador</h2>
                <dl class="mt-3 space-y-1.5 text-sm">
                  <div class="flex justify-between gap-2">
                    <dt class="text-neutral-500">Nombre</dt>
                    <dd class="font-medium text-neutral-900">{{ p.comprador.nombreCompleto }}</dd>
                  </div>
                  <div class="flex justify-between gap-2">
                    <dt class="text-neutral-500">Teléfono</dt>
                    <dd class="font-mono text-xs text-neutral-900">{{ p.comprador.telefono }}</dd>
                  </div>
                  <div class="flex justify-between gap-2">
                    <dt class="text-neutral-500">Correo</dt>
                    <dd class="break-all text-neutral-800">{{ p.comprador.correo || 'Sin correo' }}</dd>
                  </div>
                </dl>
              </section>

              <section class="rounded-xl border border-neutral-200 p-4">
                <div class="flex items-center justify-between gap-2">
                  <h2 class="text-sm font-semibold text-neutral-900">Emprendimiento</h2>
                  <span
                    class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset"
                    [class]="empClass[p.emprendimiento.estado]"
                  >
                    {{ empLabel[p.emprendimiento.estado] }}
                  </span>
                </div>
                <dl class="mt-3 space-y-1.5 text-sm">
                  <div class="flex justify-between gap-2">
                    <dt class="text-neutral-500">Snapshot</dt>
                    <dd class="font-medium text-neutral-900">{{ p.emprendimiento.nombreSnapshot }}</dd>
                  </div>
                  @if (p.emprendimiento.nombreActual !== p.emprendimiento.nombreSnapshot) {
                    <div class="flex justify-between gap-2">
                      <dt class="text-neutral-500">Nombre actual</dt>
                      <dd class="text-neutral-800">{{ p.emprendimiento.nombreActual }}</dd>
                    </div>
                  }
                  <div class="flex justify-between gap-2">
                    <dt class="text-neutral-500">WhatsApp (snapshot)</dt>
                    <dd class="font-mono text-xs text-neutral-900">{{ p.emprendimiento.whatsappSnapshot }}</dd>
                  </div>
                  <div class="flex justify-between gap-2">
                    <dt class="text-neutral-500">Slug</dt>
                    <dd class="font-mono text-xs text-neutral-600">{{ p.emprendimiento.slug }}</dd>
                  </div>
                </dl>
              </section>
            </div>

            <!-- Nota del comprador -->
            @if (p.notaComprador) {
              <section class="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 text-sm">
                <h2 class="text-xs font-semibold text-neutral-500 uppercase">Nota del comprador</h2>
                <p class="mt-1 whitespace-pre-line text-neutral-800">{{ p.notaComprador }}</p>
              </section>
            }

            <!-- Ítems (snapshots) -->
            <section class="space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h2 class="text-sm font-semibold text-neutral-900">
                  Ítems del pedido ({{ p.detalles.length }})
                </h2>
                @if (p.tieneItemsPorCotizar) {
                  <span class="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-600/20 ring-inset">
                    Incluye ítems por cotizar
                  </span>
                }
              </div>

              <div
                class="table-wrapper rounded-xl border border-neutral-200 bg-white"
                tabindex="0"
                role="region"
                aria-label="Ítems del pedido"
              >
                <table class="text-left text-sm">
                  <caption class="visually-hidden">Snapshots de ítems del pedido {{ p.codigoPedido }}</caption>
                  <thead class="bg-neutral-50 text-xs text-neutral-500 uppercase">
                    <tr>
                      <th scope="col" class="px-3 py-2.5">Producto</th>
                      <th scope="col" class="px-3 py-2.5">Presentación</th>
                      <th scope="col" class="px-3 py-2.5 text-right">Cantidad</th>
                      <th scope="col" class="px-3 py-2.5 text-right">Precio unit.</th>
                      <th scope="col" class="px-3 py-2.5 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-neutral-100">
                    @for (item of p.detalles; track item.id) {
                      <tr>
                        <th scope="row" class="px-3 py-2.5 font-medium text-neutral-900">
                          {{ item.nombreProducto }}
                        </th>
                        <td class="px-3 py-2.5 text-neutral-600" data-label="Presentación">
                          {{ item.nombrePresentacion }}
                        </td>
                        <td class="px-3 py-2.5 text-right font-mono text-xs text-neutral-800" data-label="Cantidad">
                          {{ item.cantidad }}
                        </td>
                        <td class="px-3 py-2.5 text-right whitespace-nowrap text-neutral-700" data-label="Precio unit.">
                          {{ item.requiereCotizacion ? 'Por cotizar' : usd(item.precioUnitario) }}
                        </td>
                        <td class="px-3 py-2.5 text-right font-medium whitespace-nowrap text-neutral-900" data-label="Subtotal">
                          {{ subtotal(item) }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3">
                <span class="text-sm font-medium text-neutral-700">Total referencial</span>
                <span class="text-base font-semibold text-neutral-900">
                  {{ p.totalReferencial != null ? usd(p.totalReferencial) : 'Por cotizar' }}
                </span>
              </div>
            </section>
          }
        </div>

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
export class PedidoDetalleDialogComponent {
  private readonly injector = inject(Injector);
  private readonly api = inject(ReportesAdminService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly pedidoLabel = ESTADO_PEDIDO_LABEL;
  protected readonly pedidoClass = ESTADO_PEDIDO_CLASS;
  protected readonly empLabel = ESTADO_EMPRENDIMIENTO_LABEL;
  protected readonly empClass = ESTADO_EMPRENDIMIENTO_CLASS;
  protected readonly fecha = formatFechaEcuador;
  protected readonly usd = formatUsd;

  private readonly currentId = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly pedido = signal<PedidoAdminDetalleDto | null>(null);

  open(pedidoId: string): void {
    this.currentId.set(pedidoId);
    this.pedido.set(null);
    this.error.set(null);

    const dlg = this.dialog().nativeElement;
    dlg.returnValue = '';
    if (!dlg.open) {
      dlg.showModal();
    }
    afterNextRender(
      () => dlg.querySelector<HTMLElement>('#pedido-detalle-close-top')?.focus(),
      { injector: this.injector },
    );
    this.fetchPedido(pedidoId);
  }

  protected reload(): void {
    const id = this.currentId();
    if (id) this.fetchPedido(id);
  }

  protected subtotal(item: DetallePedidoItemAdminDto): string {
    if (item.requiereCotizacion || item.precioUnitario == null) {
      return 'Por cotizar';
    }
    return formatUsd(item.precioUnitario * item.cantidad);
  }

  protected onClosed(): void {
    this.dialog().nativeElement.returnValue = '';
    this.currentId.set(null);
    this.pedido.set(null);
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

  private fetchPedido(id: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getPedidoDetalle(id).subscribe({
      next: (res) => {
        if (this.currentId() !== id) return;
        this.pedido.set(res);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        if (this.currentId() !== id) return;
        this.error.set(extractErrorMessage(err, 'No se pudo cargar el detalle del pedido.'));
        this.loading.set(false);
      },
    });
  }
}
