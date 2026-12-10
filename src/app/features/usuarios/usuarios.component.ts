import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import {
  ESTADOS_USUARIO,
  ESTADO_USUARIO_CLASS,
  ESTADO_USUARIO_LABEL,
  EstadoUsuarioAdmin,
  EstadoUsuarioOperativo,
  PaginatedUsuariosAdminDto,
  ROLES_USUARIO,
  ROL_USUARIO_CLASS,
  ROL_USUARIO_LABEL,
  RolUsuario,
  UsuarioAdminItemDto,
} from '../../core/models/admin.models';
import { extractErrorMessage } from '../../core/services/admin-api.util';
import { ToastService } from '../../core/services/toast.service';
import { UsuariosAdminService } from '../../core/services/usuarios-admin.service';
import { PaginationComponent } from '../../shared/pagination/pagination.component';
import { NuevoAdministradorDialogComponent } from './nuevo-administrador-dialog.component';

const LIMIT = 12;

@Component({
  selector: 'app-usuarios',
  imports: [PaginationComponent, NuevoAdministradorDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="usuarios-title" class="space-y-5">
      <header class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 id="usuarios-title" class="text-2xl font-semibold tracking-tight text-neutral-900">
            Usuarios
          </h1>
          <p class="mt-1 text-sm text-neutral-600">
            Gestión de cuentas registradas, administradores y estado operativo.
          </p>
        </div>

        <button
          type="button"
          (click)="abrirNuevoAdmin()"
          class="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-primary-700"
        >
          <span aria-hidden="true">+</span>
          <span>Nuevo administrador</span>
        </button>
      </header>

      <form class="flex flex-wrap items-end gap-3" (submit)="buscar($event)">
        <div class="min-w-56 flex-1 sm:max-w-xs">
          <label for="u-q" class="block text-xs font-medium text-neutral-600">Buscar</label>
          <input
            id="u-q"
            type="search"
            maxlength="100"
            placeholder="Nombre, correo o teléfono…"
            [value]="q()"
            (input)="onSearchInput($any($event.target).value)"
            class="mt-1 block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-primary"
          />
        </div>

        <div>
          <label for="u-rol" class="block text-xs font-medium text-neutral-600">Rol</label>
          <select
            id="u-rol"
            (change)="setRol($any($event.target).value)"
            class="mt-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
          >
            <option value="" [selected]="rol() === ''">Todos</option>
            @for (r of roles; track r) {
              <option [value]="r" [selected]="rol() === r">{{ rolLabel[r] }}</option>
            }
          </select>
        </div>

        <div>
          <label for="u-estado" class="block text-xs font-medium text-neutral-600">Estado</label>
          <select
            id="u-estado"
            (change)="setEstado($any($event.target).value)"
            class="mt-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
          >
            <option value="" [selected]="estado() === ''">Todos</option>
            @for (e of estados; track e) {
              <option [value]="e" [selected]="estado() === e">{{ estadoLabel[e] }}</option>
            }
          </select>
        </div>

        <button
          type="button"
          (click)="clear()"
          class="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
        >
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
          <div class="space-y-2" aria-busy="true" aria-label="Cargando usuarios">
            @for (i of skeletons; track i) {
              <div class="h-14 animate-pulse rounded-lg bg-neutral-200"></div>
            }
          </div>
        } @else if (data(); as d) {
          @if (d.items.length === 0) {
            <div class="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-600">
              No se encontraron usuarios con los filtros seleccionados.
            </div>
          } @else {
            <div
              class="table-wrapper rounded-xl border border-neutral-200 bg-white"
              tabindex="0"
              role="region"
              aria-labelledby="usuarios-title"
            >
              <table class="text-left text-sm">
                <caption class="visually-hidden">Directorio de usuarios de la plataforma</caption>
                <thead class="bg-neutral-50 text-xs text-neutral-500 uppercase">
                  <tr>
                    <th scope="col" class="px-3 py-2.5">Usuario</th>
                    <th scope="col" class="px-3 py-2.5">Correo</th>
                    <th scope="col" class="px-3 py-2.5">Teléfono</th>
                    <th scope="col" class="px-3 py-2.5">Rol</th>
                    <th scope="col" class="px-3 py-2.5">Estado</th>
                    <th scope="col" class="px-3 py-2.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-neutral-100">
                  @for (u of d.items; track u.id) {
                    <tr>
                      <th scope="row" class="px-3 py-3 font-medium text-neutral-900">
                        <span>{{ u.nombres }} {{ u.apellidos }}</span>
                        @if (isSelf(u)) {
                          <span class="ml-1.5 inline-flex rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-medium text-primary-800 ring-1 ring-primary-600/20 ring-inset">
                            Tú
                          </span>
                        }
                      </th>

                      <td class="px-3 py-3 text-neutral-700" data-label="Correo">
                        @if (u.correo) {
                          <div class="flex flex-wrap items-center gap-1.5">
                            <span class="break-all">{{ u.correo }}</span>
                            @if (u.correoVerificado) {
                              <span class="inline-flex rounded-full bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-600/20 ring-inset">
                                Verificado
                              </span>
                            } @else {
                              <span class="inline-flex rounded-full bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-600/20 ring-inset">
                                Pendiente
                              </span>
                            }
                          </div>
                        } @else {
                          <span class="text-neutral-400">Sin correo</span>
                        }
                      </td>

                      <td class="px-3 py-3 whitespace-nowrap text-neutral-600" data-label="Teléfono">
                        {{ u.telefono }}
                      </td>

                      <td class="px-3 py-3" data-label="Rol">
                        <span
                          class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset"
                          [class]="rolClass[u.rol]"
                        >
                          {{ rolLabel[u.rol] }}
                        </span>
                      </td>

                      <td class="px-3 py-3" data-label="Estado">
                        <span
                          class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset"
                          [class]="estadoClass[u.estado]"
                        >
                          {{ estadoLabel[u.estado] }}
                        </span>
                      </td>

                      <td class="px-3 py-3 text-right whitespace-nowrap">
                        @if (u.estado === 'activo') {
                          <button
                            type="button"
                            (click)="cambiarEstado(u, 'suspendido')"
                            [disabled]="isSelf(u) || updatingId() === u.id"
                            [title]="isSelf(u) ? 'No puedes suspender tu propia cuenta' : 'Suspender cuenta'"
                            class="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {{ updatingId() === u.id ? 'Actualizando…' : 'Suspender' }}
                          </button>
                        } @else {
                          <button
                            type="button"
                            (click)="cambiarEstado(u, 'activo')"
                            [disabled]="isSelf(u) || updatingId() === u.id"
                            [title]="isSelf(u) ? 'No puedes modificar tu propia cuenta' : 'Activar cuenta'"
                            class="rounded-lg bg-accent px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {{ updatingId() === u.id ? 'Actualizando…' : 'Activar' }}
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

    <app-nuevo-administrador-dialog (created)="onAdminCreated()" />
  `,
})
export class UsuariosComponent implements OnDestroy {
  private readonly api = inject(UsuariosAdminService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly nuevoAdminDialog = viewChild.required(NuevoAdministradorDialogComponent);

  protected readonly roles = ROLES_USUARIO;
  protected readonly rolLabel = ROL_USUARIO_LABEL;
  protected readonly rolClass = ROL_USUARIO_CLASS;
  protected readonly estados = ESTADOS_USUARIO;
  protected readonly estadoLabel = ESTADO_USUARIO_LABEL;
  protected readonly estadoClass = ESTADO_USUARIO_CLASS;
  protected readonly skeletons = [1, 2, 3, 4, 5];

  protected readonly q = signal('');
  protected readonly rol = signal<RolUsuario | ''>('');
  protected readonly estado = signal<EstadoUsuarioAdmin | ''>('');
  protected readonly page = signal(1);

  protected readonly loading = signal(false);
  protected readonly updatingId = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly data = signal<PaginatedUsuariosAdminDto | null>(null);

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.load();
  }

  ngOnDestroy(): void {
    if (this.searchTimer !== null) {
      clearTimeout(this.searchTimer);
    }
  }

  protected isSelf(u: UsuarioAdminItemDto): boolean {
    return this.auth.currentUser()?.id === u.id;
  }

  protected onSearchInput(value: string): void {
    this.q.set(value);
    if (this.searchTimer !== null) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      this.page.set(1);
      this.load();
    }, 350);
  }

  protected buscar(event: Event): void {
    event.preventDefault();
    if (this.searchTimer !== null) {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
    this.page.set(1);
    this.load();
  }

  protected setRol(value: string): void {
    this.rol.set(value as RolUsuario | '');
    this.page.set(1);
    this.load();
  }

  protected setEstado(value: string): void {
    this.estado.set(value as EstadoUsuarioAdmin | '');
    this.page.set(1);
    this.load();
  }

  protected clear(): void {
    if (this.searchTimer !== null) {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
    this.q.set('');
    this.rol.set('');
    this.estado.set('');
    this.page.set(1);
    this.load();
  }

  protected goTo(page: number): void {
    this.page.set(page);
    this.load();
  }

  protected abrirNuevoAdmin(): void {
    this.nuevoAdminDialog().open();
  }

  protected onAdminCreated(): void {
    this.page.set(1);
    this.load();
  }

  protected cambiarEstado(u: UsuarioAdminItemDto, nuevoEstado: EstadoUsuarioOperativo): void {
    if (this.isSelf(u) || this.updatingId()) return;

    this.updatingId.set(u.id);
    this.api.actualizarEstado(u.id, { estado: nuevoEstado }).subscribe({
      next: (updated) => {
        this.updatingId.set(null);
        this.data.update((current) =>
          current
            ? {
                ...current,
                items: current.items.map((item) => (item.id === updated.id ? updated : item)),
              }
            : current,
        );
        const accion = nuevoEstado === 'suspendido' ? 'suspendido' : 'activado';
        this.toast.success(`Usuario ${updated.nombres} ${updated.apellidos} ${accion}.`);
      },
      error: (err: unknown) => {
        this.updatingId.set(null);
        this.toast.error(extractErrorMessage(err, 'No se pudo actualizar el estado del usuario.'));
      },
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .list({
        page: this.page(),
        limit: LIMIT,
        rol: this.rol() || undefined,
        estado: this.estado() || undefined,
        q: this.q().trim() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.data.set(res);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          const message = extractErrorMessage(err, 'No se pudieron cargar los usuarios.');
          this.error.set(message);
          this.toast.error(message);
          this.loading.set(false);
        },
      });
  }
}
