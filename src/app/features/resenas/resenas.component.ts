import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  ESTADO_RESENA_CLASS,
  ESTADO_RESENA_LABEL,
  EstadoCatalogo,
  PaginatedResenasAdminDto,
  ResenaAdminItemDto,
} from '../../core/models/admin.models';
import { extractErrorMessage, formatFechaEcuador } from '../../core/services/admin-api.util';
import { ResenasAdminService } from '../../core/services/resenas-admin.service';
import { ToastService } from '../../core/services/toast.service';
import { PaginationComponent } from '../../shared/pagination/pagination.component';

const LIMIT = 12;
const MAX_MOTIVO = 1000;
const ESTRELLAS = [1, 2, 3, 4, 5] as const;

@Component({
  selector: 'app-resenas',
  imports: [PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .motivo-input:user-invalid {
      border-color: var(--color-red-500);
      background-color: rgb(254 242 242 / 0.5);
    }
  `,
  template: `
    <section aria-labelledby="resenas-title" class="space-y-5">
      <header>
        <h1 id="resenas-title" class="text-2xl font-semibold tracking-tight text-neutral-900">
          Reseñas
        </h1>
        <p class="mt-1 text-sm text-neutral-600">
          Moderación de reseñas publicadas por compradores (cumplimiento UGC). Las reseñas ocultas se excluyen del promedio público.
        </p>
      </header>

      <form class="flex flex-wrap items-end gap-3" (submit)="$event.preventDefault()">
        <div>
          <label for="r-estado" class="block text-xs font-medium text-neutral-600">Estado</label>
          <select
            id="r-estado"
            (change)="setEstado($any($event.target).value)"
            class="mt-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-primary"
          >
            <option value="" [selected]="estadoFiltro() === ''">Todos</option>
            <option value="activo" [selected]="estadoFiltro() === 'activo'">Activas</option>
            <option value="inactivo" [selected]="estadoFiltro() === 'inactivo'">Ocultas</option>
          </select>
        </div>

        <div>
          <label for="r-calificacion" class="block text-xs font-medium text-neutral-600">
            Calificación
          </label>
          <select
            id="r-calificacion"
            (change)="setCalificacion($any($event.target).value)"
            class="mt-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-primary"
          >
            <option value="" [selected]="calificacionFiltro() === ''">Todas</option>
            @for (n of estrellasDesc; track n) {
              <option [value]="n" [selected]="calificacionFiltro() === '' + n">
                {{ n }} {{ n === 1 ? 'estrella' : 'estrellas' }}
              </option>
            }
          </select>
        </div>

        <button
          type="button"
          (click)="clearFilters()"
          class="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
        >
          Limpiar filtros
        </button>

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
          <div class="space-y-2" aria-busy="true" aria-label="Cargando reseñas">
            @for (i of skeletons; track i) {
              <div class="h-16 animate-pulse rounded-lg bg-neutral-200"></div>
            }
          </div>
        } @else if (data(); as d) {
          @if (d.items.length === 0) {
            <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-600">
              No se encontraron reseñas con los filtros seleccionados.
            </div>
          } @else {
            <div
              class="table-wrapper rounded-xl border border-neutral-200 bg-white"
              tabindex="0"
              role="region"
              aria-labelledby="resenas-title"
            >
              <table class="text-left text-sm">
                <caption class="visually-hidden">Listado de reseñas para moderación UGC</caption>
                <thead class="bg-neutral-50 text-xs text-neutral-500 uppercase">
                  <tr>
                    <th scope="col" class="px-3 py-2.5">Emprendimiento</th>
                    <th scope="col" class="px-3 py-2.5">Autor</th>
                    <th scope="col" class="px-3 py-2.5">Calificación</th>
                    <th scope="col" class="px-3 py-2.5">Comentario</th>
                    <th scope="col" class="px-3 py-2.5">Fecha (Ecuador)</th>
                    <th scope="col" class="px-3 py-2.5">Estado</th>
                    <th scope="col" class="px-3 py-2.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-neutral-100">
                  @for (r of d.items; track r.id) {
                    <tr class="align-top">
                      <th scope="row" class="px-3 py-3 font-medium text-neutral-900">
                        {{ r.emprendimientoNombre }}
                      </th>
                      <td class="px-3 py-3 text-neutral-700" data-label="Autor">
                        {{ r.autorNombre }}
                      </td>
                      <td class="px-3 py-3 whitespace-nowrap" data-label="Calificación">
                        <span
                          class="inline-flex items-center gap-0.5 text-amber-500"
                          [attr.aria-label]="r.valoracion + ' de 5 estrellas'"
                          role="img"
                        >
                          @for (s of estrellas; track s) {
                            <span [class]="s <= r.valoracion ? 'text-amber-500' : 'text-neutral-300'" aria-hidden="true">★</span>
                          }
                        </span>
                        <span class="ml-1.5 text-xs font-medium text-neutral-600">{{ r.valoracion }}/5</span>
                      </td>
                      <td class="max-w-md px-3 py-3 text-neutral-700" data-label="Comentario">
                        @if (r.comentario) {
                          <p class="whitespace-pre-line">{{ r.comentario }}</p>
                        } @else {
                          <span class="text-neutral-400 italic">Sin comentario</span>
                        }
                        @if (r.estado === 'inactivo' && r.motivoModeracion) {
                          <p class="mt-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-800">
                            <span class="font-semibold">Motivo de moderación:</span> {{ r.motivoModeracion }}
                          </p>
                        }
                      </td>
                      <td class="px-3 py-3 whitespace-nowrap text-neutral-600" data-label="Fecha">
                        {{ fecha(r.fechaCreacion) }}
                      </td>
                      <td class="px-3 py-3" data-label="Estado">
                        <span
                          class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
                          [class]="estadoClass[r.estado]"
                        >
                          {{ estadoLabel[r.estado] }}
                        </span>
                      </td>
                      <td class="px-3 py-3 text-right whitespace-nowrap" data-label="Acciones">
                        @if (r.estado === 'activo') {
                          <button
                            type="button"
                            (click)="openOcultar(r)"
                            class="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
                          >
                            Ocultar
                          </button>
                        } @else {
                          <button
                            type="button"
                            [disabled]="restoringId() === r.id"
                            (click)="restaurar(r)"
                            class="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                          >
                            {{ restoringId() === r.id ? 'Restaurando…' : 'Restaurar' }}
                          </button>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <app-pagination
              [page]="d.page"
              [totalPages]="d.totalPages"
              [total]="d.total"
              (pageChange)="goTo($event)"
            />
          }
        }
      </div>
    </section>

    <!-- Modal <dialog> para ocultar una reseña con motivo opcional -->
    <dialog
      #ocultarDialog
      class="app-dialog"
      closedby="any"
      aria-labelledby="ocultar-resena-title"
      (close)="onOcultarClosed()"
      (click)="onOcultarBackdropClick($event)"
    >
      @if (targetResena(); as r) {
        <form (submit)="confirmarOcultar($event)" novalidate class="flex flex-col gap-4 p-5 sm:p-6">
          <header>
            <h1 id="ocultar-resena-title" class="text-lg font-semibold text-neutral-900">
              Ocultar reseña
            </h1>
            <p class="mt-1 text-sm text-neutral-600">
              <span class="font-medium text-neutral-900">{{ r.emprendimientoNombre }}</span> ·
              Autor: {{ r.autorNombre }} ({{ r.valoracion }}/5 ★)
            </p>
          </header>

          @if (r.comentario) {
            <blockquote class="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm text-neutral-700">
              “{{ r.comentario }}”
            </blockquote>
          }

          <div
            role="note"
            class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
          >
            La reseña dejará de mostrarse públicamente y se excluirá automáticamente del promedio de calificación del emprendimiento. Podrás restaurarla cuando lo necesites.
          </div>

          <div>
            <label for="resena-motivo" class="block text-sm font-medium text-neutral-700">
              Motivo de moderación <span class="font-normal text-neutral-500">(opcional)</span>
            </label>
            <span id="resena-motivo-hint" class="mt-0.5 block text-xs text-neutral-500">
              Máximo {{ maxMotivo }} caracteres. Ej.: contenido ofensivo, spam o información falsa.
            </span>
            <textarea
              id="resena-motivo"
              rows="3"
              [maxLength]="maxMotivo"
              [value]="motivoModeracion()"
              (input)="motivoModeracion.set($any($event.target).value)"
              (blur)="motivoTouched.set(true)"
              [attr.aria-invalid]="motivoError() ? 'true' : 'false'"
              [attr.aria-describedby]="motivoError() ? 'resena-motivo-hint resena-motivo-error' : 'resena-motivo-hint'"
              autofocus
              class="motivo-input mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
              [class]="motivoError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
            ></textarea>
            <div class="mt-1 flex items-center justify-between gap-2">
              @if (motivoError(); as err) {
                <p id="resena-motivo-error" class="text-xs text-red-600">
                  <span role="img" aria-label="Error">⚠</span> {{ err }}
                </p>
              } @else {
                <span></span>
              }
              <p class="text-xs text-neutral-400">{{ motivoModeracion().length }}/{{ maxMotivo }}</p>
            </div>
          </div>

          <footer class="flex justify-end gap-2 pt-2">
            <button
              type="button"
              (click)="ocultarDialog.close()"
              [disabled]="submitting()"
              class="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              [disabled]="submitting()"
              class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              {{ submitting() ? 'Ocultando…' : 'Confirmar ocultar' }}
            </button>
          </footer>
        </form>
      }
    </dialog>
  `,
})
export class ResenasComponent {
  private readonly api = inject(ResenasAdminService);
  private readonly toast = inject(ToastService);
  private readonly injector = inject(Injector);
  private readonly ocultarDialog = viewChild.required<ElementRef<HTMLDialogElement>>('ocultarDialog');

  protected readonly estrellas = ESTRELLAS;
  protected readonly estrellasDesc = [5, 4, 3, 2, 1] as const;
  protected readonly estadoLabel = ESTADO_RESENA_LABEL;
  protected readonly estadoClass = ESTADO_RESENA_CLASS;
  protected readonly maxMotivo = MAX_MOTIVO;
  protected readonly skeletons = [1, 2, 3, 4, 5];
  protected readonly fecha = formatFechaEcuador;

  protected readonly estadoFiltro = signal<EstadoCatalogo | ''>('');
  protected readonly calificacionFiltro = signal('');
  protected readonly page = signal(1);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly data = signal<PaginatedResenasAdminDto | null>(null);
  protected readonly restoringId = signal<string | null>(null);

  protected readonly targetResena = signal<ResenaAdminItemDto | null>(null);
  protected readonly motivoModeracion = signal('');
  protected readonly motivoTouched = signal(false);
  protected readonly submitting = signal(false);

  protected readonly motivoError = computed(() => {
    if (!this.motivoTouched()) return null;
    if (this.motivoModeracion().trim().length > MAX_MOTIVO) {
      return `El motivo no puede superar ${MAX_MOTIVO} caracteres.`;
    }
    return null;
  });

  constructor() {
    this.load();
  }

  protected setEstado(value: string): void {
    this.estadoFiltro.set(value as EstadoCatalogo | '');
    this.page.set(1);
    this.load();
  }

  protected setCalificacion(value: string): void {
    this.calificacionFiltro.set(value);
    this.page.set(1);
    this.load();
  }

  protected clearFilters(): void {
    this.estadoFiltro.set('');
    this.calificacionFiltro.set('');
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
    const cal = this.calificacionFiltro() ? Number(this.calificacionFiltro()) : undefined;

    this.api
      .list({
        page: this.page(),
        limit: LIMIT,
        estado: this.estadoFiltro() || undefined,
        calificacion: cal,
      })
      .subscribe({
        next: (res) => {
          this.data.set(res);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          const message = extractErrorMessage(err, 'No se pudieron cargar las reseñas.');
          this.error.set(message);
          this.toast.error(message);
          this.loading.set(false);
        },
      });
  }

  protected openOcultar(resena: ResenaAdminItemDto): void {
    this.targetResena.set(resena);
    this.motivoModeracion.set('');
    this.motivoTouched.set(false);
    this.submitting.set(false);

    const dlg = this.ocultarDialog().nativeElement;
    dlg.returnValue = '';
    dlg.showModal();
    afterNextRender(
      () => dlg.querySelector<HTMLElement>('#resena-motivo')?.focus(),
      { injector: this.injector },
    );
  }

  protected onOcultarClosed(): void {
    this.ocultarDialog().nativeElement.returnValue = '';
    this.targetResena.set(null);
    this.motivoModeracion.set('');
    this.motivoTouched.set(false);
    this.submitting.set(false);
  }

  protected onOcultarBackdropClick(event: MouseEvent): void {
    const dlg = this.ocultarDialog().nativeElement;
    if ('closedBy' in HTMLDialogElement.prototype || event.target !== dlg) return;
    const r = dlg.getBoundingClientRect();
    const inside =
      r.top <= event.clientY &&
      event.clientY <= r.bottom &&
      r.left <= event.clientX &&
      event.clientX <= r.right;
    if (!inside) dlg.close();
  }

  protected confirmarOcultar(event: Event): void {
    event.preventDefault();
    const target = this.targetResena();
    if (!target || this.submitting()) return;

    this.motivoTouched.set(true);
    const motivo = this.motivoModeracion().trim();
    if (motivo.length > MAX_MOTIVO) {
      this.ocultarDialog().nativeElement.querySelector<HTMLElement>('#resena-motivo')?.focus();
      return;
    }

    this.submitting.set(true);
    this.api
      .actualizarEstado(target.id, {
        estado: 'inactivo',
        ...(motivo ? { motivo } : {}),
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.ocultarDialog().nativeElement.close();
          this.toast.success('Reseña ocultada correctamente.');
          this.load();
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          this.toast.error(extractErrorMessage(err, 'No se pudo ocultar la reseña.'));
        },
      });
  }

  protected restaurar(resena: ResenaAdminItemDto): void {
    if (this.restoringId()) return;
    this.restoringId.set(resena.id);

    this.api.actualizarEstado(resena.id, { estado: 'activo' }).subscribe({
      next: () => {
        this.restoringId.set(null);
        this.toast.success('Reseña restaurada y visible públicamente.');
        this.load();
      },
      error: (err: unknown) => {
        this.restoringId.set(null);
        this.toast.error(extractErrorMessage(err, 'No se pudo restaurar la reseña.'));
      },
    });
  }
}
