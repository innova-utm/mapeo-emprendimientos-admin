import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  DocumentoLegalDto,
  ESTADO_CATALOGO_CLASS,
  ESTADO_CATALOGO_LABEL,
  EstadoCatalogo,
} from '../../core/models/admin.models';
import { extractErrorMessage, formatFechaEcuador } from '../../core/services/admin-api.util';
import { DocumentosLegalesService } from '../../core/services/documentos-legales.service';
import { ToastService } from '../../core/services/toast.service';
import { DocumentoLegalDialogComponent } from './documento-legal-dialog.component';

@Component({
  selector: 'app-documentos-legales',
  imports: [DocumentoLegalDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="documentos-legales-title" class="space-y-5">
      <header class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1
            id="documentos-legales-title"
            class="text-2xl font-semibold tracking-tight text-neutral-900"
          >
            Documentos Legales
          </h1>
          <p class="mt-1 text-sm text-neutral-600">
            Publicación y control de versiones de términos, políticas de privacidad y avisos vigentes.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div>
            <label for="doc-estado-filtro" class="visually-hidden">Filtrar documentos por estado</label>
            <select
              id="doc-estado-filtro"
              (change)="setEstadoFiltro($any($event.target).value)"
              class="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-700 focus:border-primary"
            >
              <option value="" [selected]="estadoFiltro() === ''">Estado: Todos</option>
              <option value="activo" [selected]="estadoFiltro() === 'activo'">Activos</option>
              <option value="inactivo" [selected]="estadoFiltro() === 'inactivo'">Inactivos</option>
            </select>
          </div>
          <button
            type="button"
            (click)="load()"
            class="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Actualizar
          </button>
          <button
            type="button"
            (click)="openCrear()"
            class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
          >
            + Publicar nueva versión
          </button>
        </div>
      </header>

      @if (error(); as err) {
        <div role="alert" class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {{ err }}
          <button type="button" (click)="load()" class="ml-2 font-medium underline">Reintentar</button>
        </div>
      }

      <div aria-live="polite">
        @if (loading()) {
          <div class="space-y-2" aria-busy="true" aria-label="Cargando documentos legales">
            @for (i of skeletons; track i) {
              <div class="h-16 animate-pulse rounded-lg bg-neutral-200"></div>
            }
          </div>
        } @else if (items().length === 0 && !error()) {
          <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-600">
            {{
              estadoFiltro()
                ? 'No hay documentos legales que coincidan con el estado seleccionado.'
                : 'No hay documentos legales registrados todavía.'
            }}
          </div>
        } @else if (items().length > 0) {
          <div
            class="table-wrapper rounded-xl border border-neutral-200 bg-white"
            tabindex="0"
            role="region"
            aria-labelledby="documentos-legales-title"
          >
            <table class="text-left text-sm">
              <caption class="visually-hidden">Listado de documentos legales</caption>
              <thead class="bg-neutral-50 text-xs text-neutral-500 uppercase">
                <tr>
                  <th scope="col" class="px-4 py-3">Documento</th>
                  <th scope="col" class="px-4 py-3">Tipo</th>
                  <th scope="col" class="px-4 py-3">Versión</th>
                  <th scope="col" class="px-4 py-3">Estado</th>
                  <th scope="col" class="px-4 py-3">Publicación (Ecuador)</th>
                  <th scope="col" class="px-4 py-3">Vista previa</th>
                  <th scope="col" class="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-neutral-100">
                @for (doc of items(); track doc.id) {
                  <tr class="align-top">
                    <th scope="row" class="px-4 py-3 font-medium text-neutral-900">
                      {{ doc.nombre }}
                    </th>
                    <td class="px-4 py-3 whitespace-nowrap text-neutral-700" data-label="Tipo">
                      <code class="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">{{ doc.tipo }}</code>
                    </td>
                    <td class="px-4 py-3 whitespace-nowrap font-mono text-xs text-neutral-700" data-label="Versión">
                      v{{ doc.version }}
                    </td>
                    <td class="px-4 py-3" data-label="Estado">
                      <span
                        class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
                        [class]="estadoClass[doc.estado]"
                      >
                        {{ estadoLabel[doc.estado] }}
                      </span>
                    </td>
                    <td class="px-4 py-3 whitespace-nowrap text-neutral-600" data-label="Publicación">
                      {{ fecha(doc.fechaPublicacion) }}
                    </td>
                    <td class="max-w-xs px-4 py-3 text-neutral-600" data-label="Vista previa">
                      <p class="line-clamp-2 break-all">{{ doc.contenidoUrl }}</p>
                    </td>
                    <td class="px-4 py-3 text-right whitespace-nowrap" data-label="Acciones">
                      <button
                        type="button"
                        (click)="openLectura(doc)"
                        class="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                      >
                        Ver contenido
                      </button>
                      <button
                        type="button"
                        (click)="openEditar(doc)"
                        class="ml-1.5 rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        [disabled]="togglingId() === doc.id"
                        (click)="toggleEstado(doc)"
                        class="ml-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-50"
                        [class]="
                          doc.estado === 'activo'
                            ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                            : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        "
                      >
                        {{
                          togglingId() === doc.id
                            ? 'Guardando…'
                            : doc.estado === 'activo'
                              ? 'Desactivar'
                              : 'Activar'
                        }}
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </section>

    <app-documento-legal-dialog (saved)="onSaved($event)" />

    <!-- Modal <dialog> de lectura completa -->
    <dialog
      #readDialog
      class="app-dialog"
      closedby="any"
      aria-labelledby="doc-read-title"
      (close)="onReadClosed()"
      (click)="onReadDialogClick($event)"
    >
      @if (readingDoc(); as d) {
        <div class="flex flex-col gap-4 p-5 sm:p-6">
          <header class="flex items-start justify-between gap-4">
            <div>
              <h1 id="doc-read-title" class="text-lg font-semibold text-neutral-900">
                {{ d.nombre }}
              </h1>
              <p class="mt-1 text-xs text-neutral-500">
                Tipo: <code class="rounded bg-neutral-100 px-1 py-0.5">{{ d.tipo }}</code> ·
                Versión: <span class="font-mono">v{{ d.version }}</span> ·
                Publicación: {{ fecha(d.fechaPublicacion) }}
              </p>
            </div>
            <span
              class="inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
              [class]="estadoClass[d.estado]"
            >
              {{ estadoLabel[d.estado] }}
            </span>
          </header>

          <div class="max-h-80 overflow-y-auto rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm whitespace-pre-wrap break-words text-neutral-800">
            {{ d.contenidoUrl }}
          </div>

          <footer class="flex flex-wrap items-center justify-between gap-2 pt-2">
            @if (isHttpUrl(d.contenidoUrl)) {
              <a
                [href]="d.contenidoUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="text-sm font-medium text-primary underline hover:text-primary-700"
              >
                Abrir enlace externo ↗
              </a>
            } @else {
              <span></span>
            }
            <button
              type="button"
              id="doc-read-close"
              autofocus
              (click)="readDialog.close()"
              class="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Cerrar
            </button>
          </footer>
        </div>
      }
    </dialog>
  `,
})
export class DocumentosLegalesComponent implements OnInit {
  private readonly injector = inject(Injector);
  private readonly api = inject(DocumentosLegalesService);
  private readonly toast = inject(ToastService);

  private readonly formDialog = viewChild.required(DocumentoLegalDialogComponent);
  private readonly readDialogRef = viewChild.required<ElementRef<HTMLDialogElement>>('readDialog');

  protected readonly skeletons = [1, 2, 3];
  protected readonly estadoLabel = ESTADO_CATALOGO_LABEL;
  protected readonly estadoClass = ESTADO_CATALOGO_CLASS;

  protected readonly items = signal<DocumentoLegalDto[]>([]);
  protected readonly estadoFiltro = signal<EstadoCatalogo | ''>('');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly togglingId = signal<string | null>(null);
  protected readonly readingDoc = signal<DocumentoLegalDto | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected fecha(iso: string | null | undefined): string {
    return formatFechaEcuador(iso);
  }

  protected isHttpUrl(val: string): boolean {
    return /^https?:\/\//i.test(val.trim());
  }

  protected setEstadoFiltro(value: string): void {
    this.estadoFiltro.set(value as EstadoCatalogo | '');
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.listar({ estado: this.estadoFiltro() || undefined }).subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(extractErrorMessage(err, 'No se pudieron cargar los documentos legales.'));
        this.loading.set(false);
      },
    });
  }

  protected openCrear(): void {
    this.formDialog().open({});
  }

  protected openEditar(documento: DocumentoLegalDto): void {
    this.formDialog().open({ documento });
  }

  protected openLectura(documento: DocumentoLegalDto): void {
    this.readingDoc.set(documento);
    const dlg = this.readDialogRef().nativeElement;
    dlg.returnValue = '';
    dlg.showModal();
    afterNextRender(
      () => dlg.querySelector<HTMLElement>('#doc-read-close')?.focus(),
      { injector: this.injector },
    );
  }

  protected onReadClosed(): void {
    this.readDialogRef().nativeElement.returnValue = '';
    this.readingDoc.set(null);
  }

  protected onReadDialogClick(event: MouseEvent): void {
    const dlg = this.readDialogRef().nativeElement;
    if ('closedBy' in HTMLDialogElement.prototype || event.target !== dlg) return;
    const r = dlg.getBoundingClientRect();
    const inside =
      r.top <= event.clientY &&
      event.clientY <= r.bottom &&
      r.left <= event.clientX &&
      event.clientX <= r.right;
    if (!inside) dlg.close();
  }

  protected toggleEstado(doc: DocumentoLegalDto): void {
    if (this.togglingId()) return;
    const nuevoEstado: EstadoCatalogo = doc.estado === 'activo' ? 'inactivo' : 'activo';
    this.togglingId.set(doc.id);

    this.api.actualizar(doc.id, { estado: nuevoEstado }).subscribe({
      next: (updated) => {
        this.togglingId.set(null);
        this.upsertItem(updated);
        this.toast.success(
          nuevoEstado === 'activo'
            ? `Documento “${updated.nombre}” (v${updated.version}) activado.`
            : `Documento “${updated.nombre}” (v${updated.version}) desactivado.`,
        );
      },
      error: (err: unknown) => {
        this.togglingId.set(null);
        this.toast.error(
          extractErrorMessage(err, 'No se pudo cambiar el estado del documento legal.'),
        );
      },
    });
  }

  protected onSaved(event: { documento: DocumentoLegalDto; isEdit: boolean }): void {
    this.upsertItem(event.documento);
  }

  private upsertItem(item: DocumentoLegalDto): void {
    const filtro = this.estadoFiltro();
    this.items.update((list) => {
      if (filtro && item.estado !== filtro) {
        return list.filter((d) => d.id !== item.id);
      }
      const idx = list.findIndex((d) => d.id === item.id);
      return idx >= 0 ? list.map((d) => (d.id === item.id ? item : d)) : [item, ...list];
    });
  }
}
