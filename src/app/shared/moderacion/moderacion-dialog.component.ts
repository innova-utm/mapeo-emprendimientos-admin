import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  ACCION_LABEL,
  AccionModeracion,
  ModeracionResponseDto,
  ModerarEmprendimientoDto,
} from '../../core/models/admin.models';
import { extractErrorMessage } from '../../core/services/admin-api.util';
import { EmprendimientosAdminService } from '../../core/services/emprendimientos-admin.service';
import { ToastService } from '../../core/services/toast.service';

export interface ModeracionContext {
  emprendimientoId: string;
  emprendimientoNombre: string;
  /** Acciones permitidas; la primera es la predeterminada. */
  acciones: AccionModeracion[];
  /** Si se indica, permite cerrar el reporte en la misma acción. */
  reporteId?: string;
}

const MAX_LEN = 2000;

const SUCCESS_MESSAGE: Record<AccionModeracion, string> = {
  advertencia: 'Advertencia registrada',
  suspension: 'Emprendimiento suspendido',
  reactivacion: 'Emprendimiento reactivado',
};

/** Modal nativo <dialog> reutilizable para moderar un emprendimiento. */
@Component({
  selector: 'app-moderacion-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="app-dialog"
      closedby="any"
      aria-labelledby="moderacion-title"
      (close)="onClosed()"
      (click)="onDialogClick($event)"
    >
      @if (ctx(); as c) {
        <form (submit)="submit($event)" novalidate class="flex flex-col gap-4 p-5 sm:p-6">
          <header>
            <h1 id="moderacion-title" class="text-lg font-semibold text-neutral-900">
              {{ accionLabel() }} de emprendimiento
            </h1>
            <p class="mt-1 text-sm text-neutral-600">
              <span class="font-medium text-neutral-900">{{ c.emprendimientoNombre }}</span>
            </p>
          </header>

          @if (c.acciones.length > 1) {
            <fieldset class="flex flex-wrap gap-4">
              <legend class="mb-1 text-sm font-medium text-neutral-700">Acción</legend>
              @for (a of c.acciones; track a) {
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="accion"
                    [value]="a"
                    [checked]="accion() === a"
                    (change)="accion.set(a)"
                    class="accent-primary"
                  />
                  {{ labels[a] }}
                </label>
              }
            </fieldset>
          }

          @if (accion() === 'suspension') {
            <div
              role="note"
              class="flex gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
            >
              <svg class="mt-0.5 h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
              </svg>
              <p>
                <strong>Advertencia:</strong> al suspender, la tienda
                <strong>dejará de mostrarse en el catálogo y en el mapa</strong> hasta que se
                reactive.
              </p>
            </div>
          }

          <div>
            <label for="moderacion-motivo" class="block text-sm font-medium text-neutral-700">
              Motivo <span class="text-red-600" aria-hidden="true">*</span>
            </label>
            <textarea
              id="moderacion-motivo"
              rows="4"
              [maxLength]="max"
              [value]="motivo()"
              (input)="motivo.set($any($event.target).value)"
              (blur)="motivoTouched.set(true)"
              [attr.aria-invalid]="motivoError() ? 'true' : null"
              [attr.aria-describedby]="motivoError() ? 'moderacion-motivo-error' : null"
              required
              autofocus
              class="mt-1 block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-primary"
              [class.border-red-500]="motivoError()"
            ></textarea>
            @if (motivoError(); as err) {
              <p id="moderacion-motivo-error" class="mt-1 text-xs text-red-600">{{ err }}</p>
            }
          </div>

          @if (c.reporteId) {
            <div class="space-y-3 rounded-lg bg-neutral-50 p-3">
              <label class="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  [checked]="cerrarReporte()"
                  (change)="cerrarReporte.set($any($event.target).checked)"
                  class="accent-primary"
                />
                Marcar el reporte como resuelto en la misma acción
              </label>
              @if (cerrarReporte()) {
                <div>
                  <label for="moderacion-resolucion" class="block text-sm font-medium text-neutral-700">
                    Resolución del reporte <span class="font-normal text-neutral-500">(opcional)</span>
                  </label>
                  <textarea
                    id="moderacion-resolucion"
                    rows="2"
                    [maxLength]="max"
                    [value]="resolucionReporte()"
                    (input)="resolucionReporte.set($any($event.target).value)"
                    class="mt-1 block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-primary"
                  ></textarea>
                </div>
              }
            </div>
          }

          <footer class="flex justify-end gap-2 pt-2">
            <button
              type="button"
              (click)="dialog.close()"
              [disabled]="submitting()"
              class="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              [disabled]="submitting()"
              class="rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              [class]="accion() === 'suspension' ? 'bg-red-600 hover:bg-red-700' : 'bg-primary hover:bg-primary-700'"
            >
              {{ submitting() ? 'Guardando…' : 'Confirmar ' + accionLabel().toLowerCase() }}
            </button>
          </footer>
        </form>
      }
    </dialog>
  `,
})
export class ModeracionDialogComponent {
  private readonly injector = inject(Injector);
  private readonly api = inject(EmprendimientosAdminService);
  private readonly toast = inject(ToastService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly moderated = output<ModeracionResponseDto>();

  protected readonly labels = ACCION_LABEL;
  protected readonly max = MAX_LEN;

  protected readonly ctx = signal<ModeracionContext | null>(null);
  protected readonly accion = signal<AccionModeracion>('advertencia');
  protected readonly motivo = signal('');
  protected readonly motivoTouched = signal(false);
  protected readonly submitAttempted = signal(false);
  protected readonly cerrarReporte = signal(true);
  protected readonly resolucionReporte = signal('');
  protected readonly submitting = signal(false);

  protected readonly accionLabel = computed(() => ACCION_LABEL[this.accion()]);

  /** Validación diferida: solo tras blur o intento de envío. */
  protected readonly motivoError = computed(() => {
    if (!this.motivoTouched() && !this.submitAttempted()) return null;
    return this.motivo().trim() ? null : 'El motivo es obligatorio.';
  });

  open(context: ModeracionContext): void {
    this.ctx.set(context);
    this.accion.set(context.acciones[0]);
    this.motivo.set('');
    this.motivoTouched.set(false);
    this.submitAttempted.set(false);
    this.cerrarReporte.set(true);
    this.resolucionReporte.set('');
    this.submitting.set(false);
    this.dialog().nativeElement.showModal();
    // El formulario se pinta en el siguiente render: enfocar el primer campo entonces.
    afterNextRender(
      () => this.dialog().nativeElement.querySelector<HTMLElement>('#moderacion-motivo')?.focus(),
      { injector: this.injector },
    );
  }

  protected onClosed(): void {
    this.ctx.set(null);
  }

  /** Fallback de light dismiss para navegadores sin soporte de `closedby`. */
  protected onDialogClick(event: MouseEvent): void {
    const dlg = this.dialog().nativeElement;
    if ('closedBy' in HTMLDialogElement.prototype || event.target !== dlg) return;
    const r = dlg.getBoundingClientRect();
    const inside =
      r.top <= event.clientY && event.clientY <= r.bottom &&
      r.left <= event.clientX && event.clientX <= r.right;
    if (!inside) dlg.close();
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const c = this.ctx();
    if (!c || this.submitting()) return;

    this.submitAttempted.set(true);
    if (!this.motivo().trim()) {
      (this.dialog().nativeElement.querySelector('#moderacion-motivo') as HTMLElement | null)?.focus();
      return;
    }

    const body: ModerarEmprendimientoDto = {
      accion: this.accion(),
      motivo: this.motivo().trim(),
    };
    if (c.reporteId) {
      body.reporteId = c.reporteId;
      body.cerrarReporte = this.cerrarReporte();
      const resolucion = this.resolucionReporte().trim();
      if (this.cerrarReporte() && resolucion) body.resolucionReporte = resolucion;
    }

    this.submitting.set(true);
    this.api.moderar(c.emprendimientoId, body).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.dialog().nativeElement.close();
        const extra = res.reporteCerrado ? ' y reporte cerrado' : '';
        this.toast.success(`${SUCCESS_MESSAGE[res.accion]}${extra}.`);
        this.moderated.emit(res);
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.toast.error(extractErrorMessage(err, 'No se pudo completar la moderación.'));
      },
    });
  }
}

