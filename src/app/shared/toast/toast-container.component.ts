import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  untracked,
  viewChild,
  ElementRef,
} from '@angular/core';
import { ToastService, ToastKind } from '../../core/services/toast.service';

const KIND_CLASS: Record<ToastKind, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  error: 'border-red-200 bg-red-50 text-red-900',
  info: 'border-sky-200 bg-sky-50 text-sky-900',
};

/**
 * Contenedor de toasts. Usa un popover nativo (`popover="manual"`) para
 * renderizarse en la top layer, por encima de cualquier <dialog> modal abierto.
 * Un live region persistente visually-hidden anuncia los mensajes.
 */
@Component({
  selector: 'app-toast-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="visually-hidden" aria-live="polite" aria-atomic="true">
      {{ latest() }}
    </div>
    <div
      #host
      popover="manual"
      class="pointer-events-none fixed inset-auto right-4 bottom-4 left-4 m-0 flex flex-col items-end gap-2 overflow-visible border-0 bg-transparent p-0 sm:left-auto sm:w-96"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          [attr.role]="toast.kind === 'error' ? 'alert' : null"
          class="pointer-events-auto flex w-full items-start gap-3 rounded-lg border p-3 text-sm shadow-lg"
          [class]="kindClass(toast.kind)"
        >
          <p class="flex-1 wrap-anywhere">{{ toast.message }}</p>
          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Cerrar notificación"
            class="-m-1 shrink-0 rounded p-1 hover:bg-black/5"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');

  protected latest(): string {
    const list = this.toastService.toasts();
    return list.length ? list[list.length - 1].message : '';
  }

  protected kindClass(kind: ToastKind): string {
    return KIND_CLASS[kind];
  }

  constructor() {
    effect(() => {
      const count = this.toastService.toasts().length;
      const el = this.host().nativeElement;
      untracked(() => {
        if (typeof el.showPopover !== 'function') return;
        // Re-mostrar lo lleva al frente de la top layer (sobre diálogos modales).
        if (el.matches(':popover-open')) el.hidePopover();
        if (count > 0) el.showPopover();
      });
    });
  }
}
