import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  CategoriaCatalogoDto,
  ESTADO_CATALOGO_CLASS,
  ESTADO_CATALOGO_LABEL,
  EstadoCatalogo,
} from '../../core/models/admin.models';
import { extractErrorMessage } from '../../core/services/admin-api.util';
import { CatalogosService, TipoCategoriaCatalogo } from '../../core/services/catalogos.service';
import { ToastService } from '../../core/services/toast.service';
import { CategoriaDialogComponent } from './categoria-dialog.component';

interface TabDef {
  key: TipoCategoriaCatalogo;
  label: string;
  description: string;
}

const TABS: readonly TabDef[] = [
  {
    key: 'emprendimiento',
    label: 'Categorías de Emprendimiento',
    description: 'Clasificación principal de los emprendimientos en el catálogo y mapa.',
  },
  {
    key: 'producto',
    label: 'Categorías de Producto',
    description: 'Clasificación de productos publicados por los emprendimientos.',
  },
];

@Component({
  selector: 'app-categorias',
  imports: [CategoriaDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .cat-tab {
      position: relative;
    }
    .cat-tab[aria-selected='true'] {
      color: var(--color-primary);
    }
    .cat-tab[aria-selected='true']::after {
      content: '';
      position: absolute;
      inset: auto 0 0;
      border-block-end: 3px solid var(--color-primary);
    }
  `,
  template: `
    <section aria-labelledby="categorias-title" class="space-y-5">
      <header>
        <h1 id="categorias-title" class="text-2xl font-semibold tracking-tight text-neutral-900">
          Categorías
        </h1>
        <p class="mt-1 text-sm text-neutral-600">
          Administra los catálogos de categorías de emprendimientos y productos.
        </p>
      </header>

      <!-- Pestañas accesibles (role="tablist") -->
      <div
        #tablist
        role="tablist"
        aria-label="Tipo de categorías"
        (keydown)="onTabKeydown($event)"
        class="flex overflow-x-auto border-b border-neutral-200"
      >
        @for (tab of tabs; track tab.key) {
          <button
            type="button"
            role="tab"
            [id]="'tab-' + tab.key"
            [attr.aria-selected]="activeTab() === tab.key"
            [tabindex]="activeTab() === tab.key ? 0 : -1"
            (click)="selectTab(tab.key)"
            class="cat-tab shrink-0 px-4 py-3 text-sm font-medium whitespace-nowrap text-neutral-600 hover:text-neutral-900"
          >
            {{ tab.label }}
          </button>
        }
      </div>

      @for (tab of tabs; track tab.key) {
        <div
          role="tabpanel"
          [attr.aria-labelledby]="'tab-' + tab.key"
          [hidden]="activeTab() !== tab.key"
        >
          <div class="space-y-4">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex flex-1 flex-wrap items-center gap-2">
                <div class="relative flex-1 sm:max-w-xs">
                  <label [for]="'search-' + tab.key" class="visually-hidden">
                    Buscar {{ tab.label.toLowerCase() }} por nombre
                  </label>
                  <input
                    [id]="'search-' + tab.key"
                    type="search"
                    placeholder="Buscar por nombre…"
                    [value]="searchFor(tab.key)"
                    (input)="setSearch(tab.key, $any($event.target).value)"
                    class="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-primary"
                  />
                </div>
                <div>
                  <label [for]="'estado-' + tab.key" class="visually-hidden">
                    Filtrar {{ tab.label.toLowerCase() }} por estado
                  </label>
                  <select
                    [id]="'estado-' + tab.key"
                    (change)="setEstadoFiltro(tab.key, $any($event.target).value)"
                    class="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-700 focus:border-primary"
                  >
                    <option value="" [selected]="estadoFiltroFor(tab.key) === ''">Estado: Todos</option>
                    <option value="activo" [selected]="estadoFiltroFor(tab.key) === 'activo'">Activos</option>
                    <option value="inactivo" [selected]="estadoFiltroFor(tab.key) === 'inactivo'">Inactivos</option>
                  </select>
                </div>
              </div>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  (click)="loadTipo(tab.key)"
                  class="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Actualizar
                </button>
                <button
                  type="button"
                  (click)="openCrear(tab.key)"
                  class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
                >
                  + Nueva categoría
                </button>
              </div>
            </div>

            @if (errorFor(tab.key); as err) {
              <div role="alert" class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                {{ err }}
                <button type="button" (click)="loadTipo(tab.key)" class="ml-2 font-medium underline">
                  Reintentar
                </button>
              </div>
            }

            <div aria-live="polite">
              @if (loadingFor(tab.key)) {
                <div class="space-y-2" aria-busy="true" [attr.aria-label]="'Cargando ' + tab.label">
                  @for (i of skeletons; track i) {
                    <div class="h-14 animate-pulse rounded-lg bg-neutral-200"></div>
                  }
                </div>
              } @else {
                @let filtered = filteredFor(tab.key);
                @let total = itemsFor(tab.key).length;
                @if (total === 0 && !errorFor(tab.key)) {
                  <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-600">
                    {{
                      estadoFiltroFor(tab.key)
                        ? 'No hay categorías que coincidan con el estado seleccionado.'
                        : 'No hay categorías registradas todavía.'
                    }}
                  </div>
                } @else if (filtered.length === 0 && total > 0) {
                  <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-600">
                    Ninguna categoría coincide con “{{ searchFor(tab.key) }}”.
                  </div>
                } @else if (filtered.length > 0) {
                  <div
                    class="table-wrapper rounded-xl border border-neutral-200 bg-white"
                    tabindex="0"
                    role="region"
                    [attr.aria-labelledby]="'tab-' + tab.key"
                  >
                    <table class="text-left text-sm">
                      <caption class="visually-hidden">{{ tab.label }}</caption>
                      <thead class="bg-neutral-50 text-xs text-neutral-500 uppercase">
                        <tr>
                          <th scope="col" class="px-4 py-3">Nombre</th>
                          <th scope="col" class="px-4 py-3">Descripción</th>
                          <th scope="col" class="px-4 py-3">Estado</th>
                          <th scope="col" class="px-4 py-3 text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-neutral-100">
                        @for (cat of filtered; track cat.id) {
                          <tr class="align-top">
                            <th scope="row" class="px-4 py-3 font-medium text-neutral-900">
                              {{ cat.nombre }}
                            </th>
                            <td class="max-w-md px-4 py-3 text-neutral-600" data-label="Descripción">
                              {{ cat.descripcion || '—' }}
                            </td>
                            <td class="px-4 py-3" data-label="Estado">
                              <span
                                class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
                                [class]="estadoClass[cat.estado]"
                              >
                                {{ estadoLabel[cat.estado] }}
                              </span>
                            </td>
                            <td class="px-4 py-3 text-right whitespace-nowrap" data-label="Acciones">
                              <button
                                type="button"
                                (click)="openEditar(tab.key, cat)"
                                class="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                [disabled]="togglingId() === cat.id"
                                (click)="toggleEstado(tab.key, cat)"
                                class="ml-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-50"
                                [class]="
                                  cat.estado === 'activo'
                                    ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                    : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                "
                              >
                                {{
                                  togglingId() === cat.id
                                    ? 'Guardando…'
                                    : cat.estado === 'activo'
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
              }
            </div>
          </div>
        </div>
      }
    </section>

    <app-categoria-dialog (saved)="onSaved($event)" />
  `,
})
export class CategoriasComponent implements OnInit {
  private readonly api = inject(CatalogosService);
  private readonly toast = inject(ToastService);

  private readonly tablistRef = viewChild.required<ElementRef<HTMLElement>>('tablist');
  private readonly catDialog = viewChild.required(CategoriaDialogComponent);

  protected readonly tabs = TABS;
  protected readonly skeletons = [1, 2, 3, 4];
  protected readonly estadoLabel = ESTADO_CATALOGO_LABEL;
  protected readonly estadoClass = ESTADO_CATALOGO_CLASS;

  protected readonly activeTab = signal<TipoCategoriaCatalogo>('emprendimiento');
  protected readonly togglingId = signal<string | null>(null);

  private readonly empItems = signal<CategoriaCatalogoDto[]>([]);
  private readonly prodItems = signal<CategoriaCatalogoDto[]>([]);
  private readonly empLoading = signal(false);
  private readonly prodLoading = signal(false);
  private readonly empError = signal<string | null>(null);
  private readonly prodError = signal<string | null>(null);
  private readonly empSearch = signal('');
  private readonly prodSearch = signal('');
  private readonly empEstado = signal<EstadoCatalogo | ''>('');
  private readonly prodEstado = signal<EstadoCatalogo | ''>('');

  private readonly empFiltered = computed(() => filterByNombre(this.empItems(), this.empSearch()));
  private readonly prodFiltered = computed(() =>
    filterByNombre(this.prodItems(), this.prodSearch()),
  );

  ngOnInit(): void {
    this.loadTipo('emprendimiento');
    this.loadTipo('producto');
  }

  protected selectTab(tipo: TipoCategoriaCatalogo): void {
    this.activeTab.set(tipo);
  }

  protected onTabKeydown(event: KeyboardEvent): void {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();

    const currentIdx = this.tabs.findIndex((t) => t.key === this.activeTab());
    let nextIdx = currentIdx;
    if (event.key === 'ArrowRight') nextIdx = (currentIdx + 1) % this.tabs.length;
    else if (event.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + this.tabs.length) % this.tabs.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = this.tabs.length - 1;

    const nextTab = this.tabs[nextIdx];
    this.activeTab.set(nextTab.key);
    const btn = this.tablistRef().nativeElement.querySelector<HTMLButtonElement>(`#tab-${nextTab.key}`);
    btn?.focus();
    btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  protected itemsFor(tipo: TipoCategoriaCatalogo): CategoriaCatalogoDto[] {
    return tipo === 'emprendimiento' ? this.empItems() : this.prodItems();
  }

  protected filteredFor(tipo: TipoCategoriaCatalogo): CategoriaCatalogoDto[] {
    return tipo === 'emprendimiento' ? this.empFiltered() : this.prodFiltered();
  }

  protected loadingFor(tipo: TipoCategoriaCatalogo): boolean {
    return tipo === 'emprendimiento' ? this.empLoading() : this.prodLoading();
  }

  protected errorFor(tipo: TipoCategoriaCatalogo): string | null {
    return tipo === 'emprendimiento' ? this.empError() : this.prodError();
  }

  protected searchFor(tipo: TipoCategoriaCatalogo): string {
    return tipo === 'emprendimiento' ? this.empSearch() : this.prodSearch();
  }

  protected setSearch(tipo: TipoCategoriaCatalogo, value: string): void {
    if (tipo === 'emprendimiento') this.empSearch.set(value);
    else this.prodSearch.set(value);
  }

  protected estadoFiltroFor(tipo: TipoCategoriaCatalogo): EstadoCatalogo | '' {
    return tipo === 'emprendimiento' ? this.empEstado() : this.prodEstado();
  }

  protected setEstadoFiltro(tipo: TipoCategoriaCatalogo, value: string): void {
    const filtro = value as EstadoCatalogo | '';
    if (tipo === 'emprendimiento') this.empEstado.set(filtro);
    else this.prodEstado.set(filtro);
    this.loadTipo(tipo);
  }

  protected loadTipo(tipo: TipoCategoriaCatalogo): void {
    const loadingSig = tipo === 'emprendimiento' ? this.empLoading : this.prodLoading;
    const errorSig = tipo === 'emprendimiento' ? this.empError : this.prodError;
    const itemsSig = tipo === 'emprendimiento' ? this.empItems : this.prodItems;
    const estadoFiltro = this.estadoFiltroFor(tipo) || undefined;

    loadingSig.set(true);
    errorSig.set(null);

    this.api.getCategoriasPorTipo(tipo, estadoFiltro).subscribe({
      next: (list) => {
        itemsSig.set(list);
        loadingSig.set(false);
      },
      error: (err: unknown) => {
        errorSig.set(extractErrorMessage(err, 'No se pudieron cargar las categorías.'));
        loadingSig.set(false);
      },
    });
  }

  protected openCrear(tipo: TipoCategoriaCatalogo): void {
    this.catDialog().open({ tipo });
  }

  protected openEditar(tipo: TipoCategoriaCatalogo, categoria: CategoriaCatalogoDto): void {
    this.catDialog().open({ tipo, categoria });
  }

  protected toggleEstado(tipo: TipoCategoriaCatalogo, cat: CategoriaCatalogoDto): void {
    if (this.togglingId()) return;
    const nuevoEstado: EstadoCatalogo = cat.estado === 'activo' ? 'inactivo' : 'activo';
    this.togglingId.set(cat.id);

    this.api.actualizarCategoria(tipo, cat.id, { estado: nuevoEstado }).subscribe({
      next: (updated) => {
        this.togglingId.set(null);
        this.upsertItem(tipo, updated);
        this.toast.success(
          nuevoEstado === 'activo'
            ? `Categoría “${updated.nombre}” activada.`
            : `Categoría “${updated.nombre}” desactivada.`,
        );
      },
      error: (err: unknown) => {
        this.togglingId.set(null);
        this.toast.error(extractErrorMessage(err, 'No se pudo cambiar el estado de la categoría.'));
      },
    });
  }

  protected onSaved(event: {
    tipo: TipoCategoriaCatalogo;
    categoria: CategoriaCatalogoDto;
    isEdit: boolean;
  }): void {
    this.upsertItem(event.tipo, event.categoria);
  }

  private upsertItem(tipo: TipoCategoriaCatalogo, item: CategoriaCatalogoDto): void {
    const itemsSig = tipo === 'emprendimiento' ? this.empItems : this.prodItems;
    const filtro = this.estadoFiltroFor(tipo);
    itemsSig.update((list) => {
      if (filtro && item.estado !== filtro) {
        return list.filter((c) => c.id !== item.id);
      }
      const idx = list.findIndex((c) => c.id === item.id);
      const next = idx >= 0 ? list.map((c) => (c.id === item.id ? item : c)) : [...list, item];
      return [...next].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    });
  }
}

function filterByNombre(list: CategoriaCatalogoDto[], query: string): CategoriaCatalogoDto[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((c) => c.nombre.toLowerCase().includes(q));
}
