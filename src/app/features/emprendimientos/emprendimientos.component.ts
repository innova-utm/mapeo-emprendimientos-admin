import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import {
  AccionModeracion,
  CantonResponseDto,
  CategoriaCatalogoDto,
  ESTADOS_EMPRENDIMIENTO,
  ESTADO_EMPRENDIMIENTO_CLASS,
  ESTADO_EMPRENDIMIENTO_LABEL,
  EmprendimientoAdminItemDto,
  EstadoEmprendimiento,
  PaginatedEmprendimientosAdminDto,
  ProvinciaResponseDto,
} from '../../core/models/admin.models';
import { extractErrorMessage, formatFechaEcuador } from '../../core/services/admin-api.util';
import { CatalogosService } from '../../core/services/catalogos.service';
import { EmprendimientosAdminService } from '../../core/services/emprendimientos-admin.service';
import { ToastService } from '../../core/services/toast.service';
import { ModeracionDialogComponent } from '../../shared/moderacion/moderacion-dialog.component';
import { PaginationComponent } from '../../shared/pagination/pagination.component';
import { EmprendimientoDetalleDialogComponent } from './emprendimiento-detalle-dialog.component';

const LIMIT = 12;

@Component({
  selector: 'app-emprendimientos',
  imports: [PaginationComponent, ModeracionDialogComponent, EmprendimientoDetalleDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="emp-title" class="space-y-5">
      <header>
        <h1 id="emp-title" class="text-2xl font-semibold tracking-tight text-neutral-900">
          Emprendimientos
        </h1>
        <p class="mt-1 text-sm text-neutral-600">
          Directorio de emprendimientos con acciones de moderación.
        </p>
      </header>

      <form class="flex flex-wrap items-end gap-3" (submit)="$event.preventDefault()">
        <div>
          <label for="e-estado" class="block text-xs font-medium text-neutral-600">Estado</label>
          <select id="e-estado" (change)="setFiltro('estado', $any($event.target).value)" class="mt-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm">
            <option value="">Todos</option>
            @for (e of estados; track e) {
              <option [value]="e" [selected]="estado() === e">{{ estadoLabel[e] }}</option>
            }
          </select>
        </div>
        <div>
          <label for="e-cat" class="block text-xs font-medium text-neutral-600">Categoría</label>
          <select id="e-cat" (change)="setFiltro('categoriaId', $any($event.target).value)" class="mt-1 max-w-56 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm">
            <option value="">Todas</option>
            @for (c of categorias(); track c.id) {
              <option [value]="c.id" [selected]="categoriaId() === c.id">{{ c.nombre }}</option>
            }
          </select>
        </div>
        <div>
          <label for="e-prov" class="block text-xs font-medium text-neutral-600">Provincia</label>
          <select id="e-prov" (change)="onProvincia($any($event.target).value)" class="mt-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm">
            <option value="">Todas</option>
            @for (p of provincias(); track p.id) {
              <option [value]="p.id" [selected]="provinciaId() === p.id">{{ p.nombre }}</option>
            }
          </select>
        </div>
        <div>
          <label for="e-canton" class="block text-xs font-medium text-neutral-600">Cantón</label>
          <select
            id="e-canton"
            (change)="setFiltro('cantonId', $any($event.target).value)"
            [disabled]="!provinciaId() || cantonesLoading()"
            class="mt-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm disabled:bg-neutral-100"
          >
            <option value="">{{ provinciaId() ? (cantonesLoading() ? 'Cargando…' : 'Todos') : 'Elige una provincia' }}</option>
            @for (k of cantones(); track k.id) {
              <option [value]="k.id" [selected]="cantonId() === k.id">{{ k.nombre }}</option>
            }
          </select>
        </div>
        <button type="button" (click)="clear()" class="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50">
          Limpiar filtros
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
          <div class="space-y-2" aria-busy="true" aria-label="Cargando emprendimientos">
            @for (i of skeletons; track i) {
              <div class="h-14 animate-pulse rounded-lg bg-neutral-200"></div>
            }
          </div>
        } @else if (data(); as d) {
          @if (d.items.length === 0) {
            <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-600">
              No se encontraron emprendimientos con los filtros seleccionados.
            </div>
          } @else {
            <div class="table-wrapper rounded-xl border border-neutral-200 bg-white" tabindex="0" role="region" aria-labelledby="emp-title">
              <table class="text-left text-sm">
                <caption class="visually-hidden">Directorio de emprendimientos</caption>
                <thead class="bg-neutral-50 text-xs text-neutral-500 uppercase">
                  <tr>
                    <th scope="col" class="px-3 py-2.5">Emprendimiento</th>
                    <th scope="col" class="px-3 py-2.5">Categoría</th>
                    <th scope="col" class="px-3 py-2.5">Estado</th>
                    <th scope="col" class="px-3 py-2.5">Titular</th>
                    <th scope="col" class="px-3 py-2.5">Creado (Ecuador)</th>
                    <th scope="col" class="px-3 py-2.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-neutral-100">
                  @for (e of d.items; track e.id) {
                    <tr>
                      <th scope="row" class="px-3 py-3 font-medium text-neutral-900">
                        {{ e.nombre }}
                        <span class="block text-xs font-normal text-neutral-500">{{ e.slug }}</span>
                      </th>
                      <td class="px-3 py-3" data-label="Categoría">
                        <span class="inline-flex rounded-full bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-800 ring-1 ring-primary-600/20 ring-inset">{{ e.categoriaNombre }}</span>
                      </td>
                      <td class="px-3 py-3" data-label="Estado">
                        <span class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset" [class]="estadoClass[e.estado]">{{ estadoLabel[e.estado] }}</span>
                      </td>
                      <td class="px-3 py-3 text-neutral-600" data-label="Titular">
                        {{ e.titularNombre }}
                        <span class="block text-xs text-neutral-500">{{ e.telefonoWhatsapp }}</span>
                      </td>
                      <td class="px-3 py-3 whitespace-nowrap text-neutral-600" data-label="Creado">{{ fecha(e.fechaCreacion) }}</td>
                      <td class="px-3 py-3 text-right whitespace-nowrap" data-label="Acciones">
                        <button
                          type="button"
                          (click)="verDetalle(e)"
                          class="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                        >
                          Ver detalle
                        </button>
                        @if (e.estado === 'suspendido') {
                          <button type="button" (click)="abrir(e, 'reactivacion')" class="ml-1 rounded-lg bg-accent px-2.5 py-1 text-xs font-medium text-white hover:bg-accent-700">Reactivar</button>
                        } @else {
                          <button type="button" (click)="abrir(e, 'advertencia')" class="ml-1 rounded-lg border border-amber-300 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-50">Advertir</button>
                          <button type="button" (click)="abrir(e, 'suspension')" class="ml-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700">Suspender</button>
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

    <app-moderacion-dialog (moderated)="load()" />
    <app-emprendimiento-detalle-dialog />
  `,
})
export class EmprendimientosComponent {
  private readonly api = inject(EmprendimientosAdminService);
  private readonly catalogos = inject(CatalogosService);
  private readonly toast = inject(ToastService);
  private readonly moderacion = viewChild.required(ModeracionDialogComponent);
  private readonly detalleDialog = viewChild.required(EmprendimientoDetalleDialogComponent);

  protected readonly estados = ESTADOS_EMPRENDIMIENTO;
  protected readonly estadoLabel = ESTADO_EMPRENDIMIENTO_LABEL;
  protected readonly estadoClass = ESTADO_EMPRENDIMIENTO_CLASS;
  protected readonly skeletons = [1, 2, 3, 4, 5];
  protected readonly fecha = formatFechaEcuador;

  protected readonly estado = signal<EstadoEmprendimiento | ''>('');
  protected readonly categoriaId = signal('');
  protected readonly provinciaId = signal('');
  protected readonly cantonId = signal('');
  protected readonly page = signal(1);

  protected readonly categorias = signal<CategoriaCatalogoDto[]>([]);
  protected readonly provincias = signal<ProvinciaResponseDto[]>([]);
  protected readonly cantones = signal<CantonResponseDto[]>([]);
  protected readonly cantonesLoading = signal(false);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly data = signal<PaginatedEmprendimientosAdminDto | null>(null);

  constructor() {
    this.catalogos.getCategorias().subscribe({
      next: (c) => this.categorias.set(c),
      error: (e: unknown) => this.toast.error(extractErrorMessage(e, 'No se pudieron cargar las categorías.')),
    });
    this.catalogos.getProvincias().subscribe({
      next: (p) => this.provincias.set(p),
      error: (e: unknown) => this.toast.error(extractErrorMessage(e, 'No se pudieron cargar las provincias.')),
    });
    this.load();
  }

  protected setFiltro(key: 'estado' | 'categoriaId' | 'cantonId', value: string): void {
    if (key === 'estado') this.estado.set(value as EstadoEmprendimiento | '');
    else if (key === 'categoriaId') this.categoriaId.set(value);
    else this.cantonId.set(value);
    this.page.set(1);
    this.load();
  }

  protected onProvincia(id: string): void {
    this.provinciaId.set(id);
    this.cantonId.set('');
    this.cantones.set([]);
    this.page.set(1);
    if (id) {
      this.cantonesLoading.set(true);
      this.catalogos.getCantones(id).subscribe({
        next: (k) => {
          if (this.provinciaId() === id) this.cantones.set(k);
          this.cantonesLoading.set(false);
        },
        error: (e: unknown) => {
          this.cantonesLoading.set(false);
          this.toast.error(extractErrorMessage(e, 'No se pudieron cargar los cantones.'));
        },
      });
    }
    this.load();
  }

  protected clear(): void {
    this.estado.set('');
    this.categoriaId.set('');
    this.provinciaId.set('');
    this.cantonId.set('');
    this.cantones.set([]);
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
        estado: this.estado() || undefined,
        categoriaId: this.categoriaId() || undefined,
        provinciaId: this.provinciaId() || undefined,
        cantonId: this.cantonId() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.data.set(res);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          const message = extractErrorMessage(err, 'No se pudieron cargar los emprendimientos.');
          this.error.set(message);
          this.toast.error(message);
          this.loading.set(false);
        },
      });
  }

  protected verDetalle(e: EmprendimientoAdminItemDto): void {
    this.detalleDialog().open(e.id, e.nombre);
  }

  protected abrir(e: EmprendimientoAdminItemDto, accion: AccionModeracion): void {
    this.moderacion().open({
      emprendimientoId: e.id,
      emprendimientoNombre: e.nombre,
      acciones: [accion],
    });
  }
}
