import { HttpErrorResponse } from '@angular/common/http';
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
  CategoriaCatalogoDto,
  CreateCategoriaAdminDto,
  ESTADOS_CATALOGO,
  ESTADO_CATALOGO_LABEL,
  EstadoCatalogo,
  UpdateCategoriaAdminDto,
} from '../../core/models/admin.models';
import { extractErrorMessage } from '../../core/services/admin-api.util';
import { CatalogosService, TipoCategoriaCatalogo } from '../../core/services/catalogos.service';
import { ToastService } from '../../core/services/toast.service';

export interface CategoriaDialogContext {
  tipo: TipoCategoriaCatalogo;
  categoria?: CategoriaCatalogoDto;
}

const MAX_NOMBRE = 100;
const MAX_DESCRIPCION = 500;

/** Modal nativo <dialog> reutilizable para crear y editar categorías. */
@Component({
  selector: 'app-categoria-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="app-dialog"
      closedby="any"
      aria-labelledby="cat-dialog-title"
      (close)="onClosed()"
      (click)="onDialogClick($event)"
    >
      @if (ctx(); as c) {
        <form (submit)="submit($event)" novalidate class="flex flex-col gap-4 p-5 sm:p-6">
          <header>
            <h1 id="cat-dialog-title" class="text-lg font-semibold text-neutral-900">
              {{ c.categoria ? 'Editar categoría' : 'Nueva categoría' }}
            </h1>
            <p class="mt-1 text-sm text-neutral-600">
              {{
                c.tipo === 'emprendimiento'
                  ? 'Categoría de emprendimiento'
                  : 'Categoría de producto'
              }}
            </p>
          </header>

          @if (serverError(); as sErr) {
            <div role="alert" class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {{ sErr }}
            </div>
          }

          <div>
            <label for="cat-nombre" class="block text-sm font-medium text-neutral-700">
              Nombre <span class="text-red-600" aria-hidden="true">*</span>
            </label>
            <span id="cat-nombre-hint" class="mt-0.5 block text-xs text-neutral-500">
              Máximo {{ maxNombre }} caracteres.
            </span>
            <input
              id="cat-nombre"
              type="text"
              [maxLength]="maxNombre"
              [value]="nombre()"
              (input)="onNombreInput($any($event.target).value)"
              (blur)="nombreTouched.set(true)"
              [attr.aria-invalid]="nombreError() ? 'true' : 'false'"
              [attr.aria-describedby]="nombreError() ? 'cat-nombre-hint cat-nombre-error' : 'cat-nombre-hint'"
              required
              autofocus
              class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
              [class]="nombreError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
            />
            @if (nombreError(); as err) {
              <p id="cat-nombre-error" class="mt-1 text-xs text-red-600">
                <span role="img" aria-label="Error">⚠</span> {{ err }}
              </p>
            }
          </div>

          <div>
            <label for="cat-descripcion" class="block text-sm font-medium text-neutral-700">
              Descripción <span class="font-normal text-neutral-500">(opcional)</span>
            </label>
            <span id="cat-desc-hint" class="mt-0.5 block text-xs text-neutral-500">
              Máximo {{ maxDescripcion }} caracteres.
            </span>
            <textarea
              id="cat-descripcion"
              rows="3"
              [maxLength]="maxDescripcion"
              [value]="descripcion()"
              (input)="descripcion.set($any($event.target).value)"
              aria-describedby="cat-desc-hint"
              class="mt-1 block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-primary"
            ></textarea>
          </div>

          <div>
            <label for="cat-estado" class="block text-sm font-medium text-neutral-700">Estado</label>
            <select
              id="cat-estado"
              [value]="estado()"
              (change)="estado.set($any($event.target).value)"
              class="mt-1 block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-primary"
            >
              @for (e of estados; track e) {
                <option [value]="e" [selected]="estado() === e">{{ estadoLabel[e] }}</option>
              }
            </select>
          </div>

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
              class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-60"
            >
              {{ submitting() ? 'Guardando…' : c.categoria ? 'Guardar cambios' : 'Crear categoría' }}
            </button>
          </footer>
        </form>
      }
    </dialog>
  `,
})
export class CategoriaDialogComponent {
  private readonly injector = inject(Injector);
  private readonly api = inject(CatalogosService);
  private readonly toast = inject(ToastService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly saved = output<{ tipo: TipoCategoriaCatalogo; categoria: CategoriaCatalogoDto; isEdit: boolean }>();

  protected readonly maxNombre = MAX_NOMBRE;
  protected readonly maxDescripcion = MAX_DESCRIPCION;
  protected readonly estados = ESTADOS_CATALOGO;
  protected readonly estadoLabel = ESTADO_CATALOGO_LABEL;

  protected readonly ctx = signal<CategoriaDialogContext | null>(null);
  protected readonly nombre = signal('');
  protected readonly descripcion = signal('');
  protected readonly estado = signal<EstadoCatalogo>('activo');
  protected readonly nombreTouched = signal(false);
  protected readonly submitAttempted = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly submitting = signal(false);

  /** Validación diferida: solo tras blur o intento de envío. */
  protected readonly nombreError = computed(() => {
    if (!this.nombreTouched() && !this.submitAttempted()) return null;
    const val = this.nombre().trim();
    if (!val) return 'El nombre es obligatorio.';
    if (val.length > MAX_NOMBRE) return `El nombre no puede superar ${MAX_NOMBRE} caracteres.`;
    return null;
  });

  open(context: CategoriaDialogContext): void {
    this.ctx.set(context);
    this.nombre.set(context.categoria?.nombre ?? '');
    this.descripcion.set(context.categoria?.descripcion ?? '');
    this.estado.set(context.categoria?.estado ?? 'activo');
    this.nombreTouched.set(false);
    this.submitAttempted.set(false);
    this.serverError.set(null);
    this.submitting.set(false);

    const dlg = this.dialog().nativeElement;
    dlg.returnValue = '';
    dlg.showModal();
    afterNextRender(
      () => dlg.querySelector<HTMLElement>('#cat-nombre')?.focus(),
      { injector: this.injector },
    );
  }

  protected onNombreInput(value: string): void {
    this.nombre.set(value);
    if (this.serverError()) this.serverError.set(null);
  }

  protected onClosed(): void {
    this.dialog().nativeElement.returnValue = '';
    this.ctx.set(null);
  }

  /** Fallback de light dismiss para navegadores sin soporte de `closedby`. */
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

  protected submit(event: Event): void {
    event.preventDefault();
    const c = this.ctx();
    if (!c || this.submitting()) return;

    this.submitAttempted.set(true);
    this.serverError.set(null);

    const nombreTrim = this.nombre().trim();
    if (!nombreTrim || nombreTrim.length > MAX_NOMBRE) {
      this.dialog().nativeElement.querySelector<HTMLElement>('#cat-nombre')?.focus();
      return;
    }

    const descTrim = this.descripcion().trim();
    const isEdit = Boolean(c.categoria);

    this.submitting.set(true);
    const req$ = c.categoria
      ? this.api.actualizarCategoria(c.tipo, c.categoria.id, {
          nombre: nombreTrim,
          descripcion: descTrim || null,
          estado: this.estado(),
        } satisfies UpdateCategoriaAdminDto)
      : this.api.crearCategoria(c.tipo, {
          nombre: nombreTrim,
          ...(descTrim ? { descripcion: descTrim } : {}),
          estado: this.estado(),
        } satisfies CreateCategoriaAdminDto);

    req$.subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.dialog().nativeElement.close();
        this.toast.success(isEdit ? 'Categoría actualizada.' : 'Categoría creada.');
        this.saved.emit({ tipo: c.tipo, categoria: res, isEdit });
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        if (err instanceof HttpErrorResponse && err.status === 409) {
          const msg = extractErrorMessage(err, 'Ya existe una categoría con ese nombre.');
          this.serverError.set(msg);
          this.toast.error(msg);
          this.dialog().nativeElement.querySelector<HTMLElement>('#cat-nombre')?.focus();
          return;
        }
        const msg = extractErrorMessage(err, 'No se pudo guardar la categoría.');
        this.serverError.set(msg);
        this.toast.error(msg);
      },
    });
  }
}
