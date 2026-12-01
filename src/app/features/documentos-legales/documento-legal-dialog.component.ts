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
  CreateDocumentoLegalAdminDto,
  DocumentoLegalDto,
  ESTADOS_CATALOGO,
  ESTADO_CATALOGO_LABEL,
  EstadoCatalogo,
  UpdateDocumentoLegalAdminDto,
} from '../../core/models/admin.models';
import { extractErrorMessage } from '../../core/services/admin-api.util';
import { DocumentosLegalesService } from '../../core/services/documentos-legales.service';
import { ToastService } from '../../core/services/toast.service';

export interface DocumentoLegalDialogContext {
  documento?: DocumentoLegalDto;
}

const MAX_NOMBRE = 150;
const MAX_TIPO = 50;
const MAX_VERSION = 30;

/** Modal nativo <dialog> para publicar nueva versión o editar un documento legal. */
@Component({
  selector: 'app-documento-legal-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="app-dialog"
      closedby="any"
      aria-labelledby="doc-dialog-title"
      (close)="onClosed()"
      (click)="onDialogClick($event)"
    >
      @if (ctx(); as c) {
        <form (submit)="submit($event)" novalidate class="flex flex-col gap-4 p-5 sm:p-6">
          <header>
            <h1 id="doc-dialog-title" class="text-lg font-semibold text-neutral-900">
              {{ c.documento ? 'Editar documento legal' : 'Publicar nueva versión' }}
            </h1>
            <p class="mt-1 text-sm text-neutral-600">
              {{
                c.documento
                  ? 'Actualiza el título, contenido/URL, estado o fecha de vigencia.'
                  : 'Registra una nueva versión de términos, política de privacidad o aviso legal.'
              }}
            </p>
          </header>

          @if (serverError(); as sErr) {
            <div role="alert" class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {{ sErr }}
            </div>
          }

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="doc-tipo" class="block text-sm font-medium text-neutral-700">
                Tipo <span class="text-red-600" aria-hidden="true">*</span>
              </label>
              <span id="doc-tipo-hint" class="mt-0.5 block text-xs text-neutral-500">
                Ej. terminos_uso, politica_privacidad
              </span>
              <input
                id="doc-tipo"
                type="text"
                list="doc-tipos-sugeridos"
                [maxLength]="maxTipo"
                [disabled]="!!c.documento"
                [value]="tipo()"
                (input)="onTipoInput($any($event.target).value)"
                (blur)="tipoTouched.set(true)"
                [attr.aria-invalid]="tipoError() ? 'true' : 'false'"
                [attr.aria-describedby]="tipoError() ? 'doc-tipo-hint doc-tipo-error' : 'doc-tipo-hint'"
                required
                class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary disabled:bg-neutral-100 disabled:text-neutral-500"
                [class]="tipoError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
              />
              <datalist id="doc-tipos-sugeridos">
                <option value="terminos_uso"></option>
                <option value="politica_privacidad"></option>
                <option value="terminos"></option>
                <option value="aviso_legal"></option>
              </datalist>
              @if (tipoError(); as err) {
                <p id="doc-tipo-error" class="mt-1 text-xs text-red-600">
                  <span role="img" aria-label="Error">⚠</span> {{ err }}
                </p>
              }
            </div>

            <div>
              <label for="doc-version" class="block text-sm font-medium text-neutral-700">
                Versión <span class="text-red-600" aria-hidden="true">*</span>
              </label>
              <span id="doc-version-hint" class="mt-0.5 block text-xs text-neutral-500">
                Ej. 1.0, 2.0
              </span>
              <input
                id="doc-version"
                type="text"
                [maxLength]="maxVersion"
                [disabled]="!!c.documento"
                [value]="version()"
                (input)="onVersionInput($any($event.target).value)"
                (blur)="versionTouched.set(true)"
                [attr.aria-invalid]="versionError() ? 'true' : 'false'"
                [attr.aria-describedby]="versionError() ? 'doc-version-hint doc-version-error' : 'doc-version-hint'"
                required
                class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary disabled:bg-neutral-100 disabled:text-neutral-500"
                [class]="versionError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
              />
              @if (versionError(); as err) {
                <p id="doc-version-error" class="mt-1 text-xs text-red-600">
                  <span role="img" aria-label="Error">⚠</span> {{ err }}
                </p>
              }
            </div>
          </div>

          <div>
            <label for="doc-nombre" class="block text-sm font-medium text-neutral-700">
              Nombre / Título <span class="text-red-600" aria-hidden="true">*</span>
            </label>
            <input
              id="doc-nombre"
              type="text"
              [maxLength]="maxNombre"
              [value]="nombre()"
              (input)="nombre.set($any($event.target).value)"
              (blur)="nombreTouched.set(true)"
              [attr.aria-invalid]="nombreError() ? 'true' : 'false'"
              [attr.aria-describedby]="nombreError() ? 'doc-nombre-error' : null"
              required
              class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
              [class]="nombreError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
            />
            @if (nombreError(); as err) {
              <p id="doc-nombre-error" class="mt-1 text-xs text-red-600">
                <span role="img" aria-label="Error">⚠</span> {{ err }}
              </p>
            }
          </div>

          <div>
            <label for="doc-contenido" class="block text-sm font-medium text-neutral-700">
              Contenido / URL del documento (<code>contenidoUrl</code>)
              <span class="text-red-600" aria-hidden="true">*</span>
            </label>
            <span id="doc-contenido-hint" class="mt-0.5 block text-xs text-neutral-500">
              Ingresa la URL pública o el contenido del documento legal.
            </span>
            <textarea
              id="doc-contenido"
              rows="5"
              [value]="contenidoUrl()"
              (input)="contenidoUrl.set($any($event.target).value)"
              (blur)="contenidoTouched.set(true)"
              [attr.aria-invalid]="contenidoError() ? 'true' : 'false'"
              [attr.aria-describedby]="contenidoError() ? 'doc-contenido-hint doc-contenido-error' : 'doc-contenido-hint'"
              required
              class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
              [class]="contenidoError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
            ></textarea>
            @if (contenidoError(); as err) {
              <p id="doc-contenido-error" class="mt-1 text-xs text-red-600">
                <span role="img" aria-label="Error">⚠</span> {{ err }}
              </p>
            }
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="doc-estado" class="block text-sm font-medium text-neutral-700">Estado</label>
              <select
                id="doc-estado"
                [value]="estado()"
                (change)="estado.set($any($event.target).value)"
                class="mt-1 block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-primary"
              >
                @for (e of estados; track e) {
                  <option [value]="e" [selected]="estado() === e">{{ estadoLabel[e] }}</option>
                }
              </select>
            </div>

            <div>
              <label for="doc-fecha" class="block text-sm font-medium text-neutral-700">
                Fecha de publicación <span class="font-normal text-neutral-500">(opcional)</span>
              </label>
              <input
                id="doc-fecha"
                type="datetime-local"
                [value]="fechaLocal()"
                (input)="fechaLocal.set($any($event.target).value)"
                class="mt-1 block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-primary"
              />
            </div>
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
              {{ submitting() ? 'Guardando…' : c.documento ? 'Guardar cambios' : 'Publicar versión' }}
            </button>
          </footer>
        </form>
      }
    </dialog>
  `,
})
export class DocumentoLegalDialogComponent {
  private readonly injector = inject(Injector);
  private readonly api = inject(DocumentosLegalesService);
  private readonly toast = inject(ToastService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly saved = output<{ documento: DocumentoLegalDto; isEdit: boolean }>();

  protected readonly maxNombre = MAX_NOMBRE;
  protected readonly maxTipo = MAX_TIPO;
  protected readonly maxVersion = MAX_VERSION;
  protected readonly estados = ESTADOS_CATALOGO;
  protected readonly estadoLabel = ESTADO_CATALOGO_LABEL;

  protected readonly ctx = signal<DocumentoLegalDialogContext | null>(null);
  protected readonly tipo = signal('');
  protected readonly version = signal('');
  protected readonly nombre = signal('');
  protected readonly contenidoUrl = signal('');
  protected readonly estado = signal<EstadoCatalogo>('activo');
  protected readonly fechaLocal = signal('');

  protected readonly tipoTouched = signal(false);
  protected readonly versionTouched = signal(false);
  protected readonly nombreTouched = signal(false);
  protected readonly contenidoTouched = signal(false);
  protected readonly submitAttempted = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly submitting = signal(false);

  protected readonly tipoError = computed(() => {
    if (this.ctx()?.documento) return null;
    if (!this.tipoTouched() && !this.submitAttempted()) return null;
    return this.tipo().trim() ? null : 'El tipo es obligatorio.';
  });

  protected readonly versionError = computed(() => {
    if (this.ctx()?.documento) return null;
    if (!this.versionTouched() && !this.submitAttempted()) return null;
    return this.version().trim() ? null : 'La versión es obligatoria.';
  });

  protected readonly nombreError = computed(() => {
    if (!this.nombreTouched() && !this.submitAttempted()) return null;
    return this.nombre().trim() ? null : 'El nombre es obligatorio.';
  });

  protected readonly contenidoError = computed(() => {
    if (!this.contenidoTouched() && !this.submitAttempted()) return null;
    return this.contenidoUrl().trim() ? null : 'El contenido o URL es obligatorio.';
  });

  open(context: DocumentoLegalDialogContext = {}): void {
    const doc = context.documento;
    this.ctx.set(context);
    this.tipo.set(doc?.tipo ?? '');
    this.version.set(doc?.version ?? '');
    this.nombre.set(doc?.nombre ?? '');
    this.contenidoUrl.set(doc?.contenidoUrl ?? '');
    this.estado.set(doc?.estado ?? 'activo');
    this.fechaLocal.set(isoToDatetimeLocal(doc?.fechaPublicacion));

    this.tipoTouched.set(false);
    this.versionTouched.set(false);
    this.nombreTouched.set(false);
    this.contenidoTouched.set(false);
    this.submitAttempted.set(false);
    this.serverError.set(null);
    this.submitting.set(false);

    const dlg = this.dialog().nativeElement;
    dlg.returnValue = '';
    dlg.showModal();
    const firstId = doc ? '#doc-nombre' : '#doc-tipo';
    afterNextRender(
      () => dlg.querySelector<HTMLElement>(firstId)?.focus(),
      { injector: this.injector },
    );
  }

  protected onTipoInput(value: string): void {
    this.tipo.set(value);
    if (this.serverError()) this.serverError.set(null);
  }

  protected onVersionInput(value: string): void {
    this.version.set(value);
    if (this.serverError()) this.serverError.set(null);
  }

  protected onClosed(): void {
    this.dialog().nativeElement.returnValue = '';
    this.ctx.set(null);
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

  protected submit(event: Event): void {
    event.preventDefault();
    const c = this.ctx();
    if (!c || this.submitting()) return;

    this.submitAttempted.set(true);
    this.serverError.set(null);

    const isEdit = Boolean(c.documento);
    if (
      (!isEdit && (!this.tipo().trim() || !this.version().trim())) ||
      !this.nombre().trim() ||
      !this.contenidoUrl().trim()
    ) {
      const firstInvalid = this.dialog().nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]');
      firstInvalid?.focus();
      return;
    }

    const fechaIso = datetimeLocalToIso(this.fechaLocal());
    this.submitting.set(true);

    const req$ = c.documento
      ? this.api.actualizar(c.documento.id, {
          nombre: this.nombre().trim(),
          contenidoUrl: this.contenidoUrl().trim(),
          estado: this.estado(),
          ...(fechaIso ? { fechaPublicacion: fechaIso } : {}),
        } satisfies UpdateDocumentoLegalAdminDto)
      : this.api.crear({
          tipo: this.tipo().trim(),
          version: this.version().trim(),
          nombre: this.nombre().trim(),
          contenidoUrl: this.contenidoUrl().trim(),
          estado: this.estado(),
          ...(fechaIso ? { fechaPublicacion: fechaIso } : {}),
        } satisfies CreateDocumentoLegalAdminDto);

    req$.subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.dialog().nativeElement.close();
        this.toast.success(
          isEdit ? 'Documento legal actualizado.' : 'Nueva versión publicada.',
        );
        this.saved.emit({ documento: res, isEdit });
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        if (err instanceof HttpErrorResponse && err.status === 409) {
          const msg = extractErrorMessage(
            err,
            'Ya existe un documento con el mismo tipo y versión.',
          );
          this.serverError.set(msg);
          this.toast.error(msg);
          return;
        }
        const msg = extractErrorMessage(err, 'No se pudo guardar el documento legal.');
        this.serverError.set(msg);
        this.toast.error(msg);
      },
    });
  }
}

function isoToDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function datetimeLocalToIso(local: string): string | undefined {
  if (!local.trim()) return undefined;
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}
