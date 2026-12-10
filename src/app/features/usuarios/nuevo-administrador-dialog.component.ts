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
import { CrearAdministradorDto, UsuarioAdminItemDto } from '../../core/models/admin.models';
import { extractErrorMessage } from '../../core/services/admin-api.util';
import { ToastService } from '../../core/services/toast.service';
import { UsuariosAdminService } from '../../core/services/usuarios-admin.service';

const MAX_NOMBRE = 100;
const MAX_EMAIL = 255;
const MIN_PASS = 8;
const MAX_PASS = 128;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const E164_REGEX = /^\+[1-9]\d{7,14}$/;

/** Modal nativo <dialog> para registrar una nueva cuenta con rol administrador. */
@Component({
  selector: 'app-nuevo-administrador-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="app-dialog"
      closedby="any"
      aria-labelledby="new-admin-title"
      (close)="onClosed()"
      (pointerdown)="onPointerDown($event)"
      (pointerup)="onPointerUp($event)"
    >
      @if (openState()) {
        <form (submit)="submit($event)" novalidate class="flex flex-col gap-4 p-5 sm:p-6">
          <header class="flex items-start justify-between gap-3">
            <div>
              <h1 id="new-admin-title" class="text-lg font-semibold text-neutral-900">
                Nuevo administrador
              </h1>
              <p class="mt-1 text-sm text-neutral-600">
                Registra una nueva cuenta con permisos de administración en la plataforma.
              </p>
            </div>
            <button
              type="button"
              (click)="dialog.close()"
              [disabled]="submitting()"
              aria-label="Cerrar ventana"
              class="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 disabled:opacity-50"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </header>

          @if (serverError(); as sErr) {
            <div role="alert" class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {{ sErr }}
            </div>
          }

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label for="adm-nombres" class="block text-sm font-medium text-neutral-700">
                Nombres <span class="text-red-600" aria-hidden="true">*</span>
              </label>
              <span id="adm-nombres-hint" class="mt-0.5 block text-xs text-neutral-500">
                Máximo {{ maxNombre }} caracteres.
              </span>
              <input
                id="adm-nombres"
                type="text"
                autocomplete="given-name"
                [maxLength]="maxNombre"
                required
                autofocus
                placeholder="Carlos"
                [value]="nombres()"
                (input)="onFieldChange('nombres', $any($event.target).value)"
                (blur)="nombresTouched.set(true)"
                [attr.aria-invalid]="nombresError() ? 'true' : 'false'"
                [attr.aria-describedby]="nombresError() ? 'adm-nombres-hint adm-nombres-error' : 'adm-nombres-hint'"
                class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
                [class]="nombresError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
              />
              @if (nombresError(); as err) {
                <p id="adm-nombres-error" class="mt-1 text-xs text-red-600">
                  <span role="img" aria-label="Error">⚠</span> {{ err }}
                </p>
              }
            </div>

            <div>
              <label for="adm-apellidos" class="block text-sm font-medium text-neutral-700">
                Apellidos <span class="text-red-600" aria-hidden="true">*</span>
              </label>
              <span id="adm-apellidos-hint" class="mt-0.5 block text-xs text-neutral-500">
                Máximo {{ maxNombre }} caracteres.
              </span>
              <input
                id="adm-apellidos"
                type="text"
                autocomplete="family-name"
                [maxLength]="maxNombre"
                required
                placeholder="Mendoza"
                [value]="apellidos()"
                (input)="onFieldChange('apellidos', $any($event.target).value)"
                (blur)="apellidosTouched.set(true)"
                [attr.aria-invalid]="apellidosError() ? 'true' : 'false'"
                [attr.aria-describedby]="apellidosError() ? 'adm-apellidos-hint adm-apellidos-error' : 'adm-apellidos-hint'"
                class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
                [class]="apellidosError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
              />
              @if (apellidosError(); as err) {
                <p id="adm-apellidos-error" class="mt-1 text-xs text-red-600">
                  <span role="img" aria-label="Error">⚠</span> {{ err }}
                </p>
              }
            </div>
          </div>

          <div>
            <label for="adm-correo" class="block text-sm font-medium text-neutral-700">
              Correo electrónico <span class="text-red-600" aria-hidden="true">*</span>
            </label>
            <span id="adm-correo-hint" class="mt-0.5 block text-xs text-neutral-500">
              Formato: carlos.admin&#64;mapeo.local
            </span>
            <input
              id="adm-correo"
              type="email"
              inputmode="email"
              autocomplete="email"
              [maxLength]="maxEmail"
              required
              placeholder="carlos.admin@mapeo.local"
              [value]="correo()"
              (input)="onFieldChange('correo', $any($event.target).value)"
              (blur)="correoTouched.set(true)"
              [attr.aria-invalid]="correoError() ? 'true' : 'false'"
              [attr.aria-describedby]="correoError() ? 'adm-correo-hint adm-correo-error' : 'adm-correo-hint'"
              class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
              [class]="correoError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
            />
            @if (correoError(); as err) {
              <p id="adm-correo-error" class="mt-1 text-xs text-red-600">
                <span role="img" aria-label="Error">⚠</span> {{ err }}
              </p>
            }
          </div>

          <div>
            <label for="adm-telefono" class="block text-sm font-medium text-neutral-700">
              Teléfono (E.164) <span class="text-red-600" aria-hidden="true">*</span>
            </label>
            <span id="adm-telefono-hint" class="mt-0.5 block text-xs text-neutral-500">
              Incluye prefijo de país (ej. +593991112233).
            </span>
            <input
              id="adm-telefono"
              type="tel"
              inputmode="tel"
              autocomplete="tel"
              required
              placeholder="+593991112233"
              [value]="telefono()"
              (input)="onFieldChange('telefono', $any($event.target).value)"
              (blur)="telefonoTouched.set(true)"
              [attr.aria-invalid]="telefonoError() ? 'true' : 'false'"
              [attr.aria-describedby]="telefonoError() ? 'adm-telefono-hint adm-telefono-error' : 'adm-telefono-hint'"
              class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
              [class]="telefonoError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
            />
            @if (telefonoError(); as err) {
              <p id="adm-telefono-error" class="mt-1 text-xs text-red-600">
                <span role="img" aria-label="Error">⚠</span> {{ err }}
              </p>
            }
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label for="adm-pass" class="block text-sm font-medium text-neutral-700">
                Contraseña inicial <span class="text-red-600" aria-hidden="true">*</span>
              </label>
              <span id="adm-pass-hint" class="mt-0.5 block text-xs text-neutral-500">
                Mínimo {{ minPass }} caracteres.
              </span>
              <div class="relative mt-1">
                <input
                  id="adm-pass"
                  [type]="showPass() ? 'text' : 'password'"
                  autocomplete="new-password"
                  [minLength]="minPass"
                  [maxLength]="maxPass"
                  required
                  [value]="contrasena()"
                  (input)="onFieldChange('contrasena', $any($event.target).value)"
                  (blur)="passTouched.set(true)"
                  [attr.aria-invalid]="passError() ? 'true' : 'false'"
                  [attr.aria-describedby]="passError() ? 'adm-pass-hint adm-pass-error' : 'adm-pass-hint'"
                  class="block w-full rounded-lg border py-2 pr-12 pl-3 text-sm focus:border-primary"
                  [class]="passError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
                />
                <button
                  type="button"
                  (click)="showPass.update((v) => !v)"
                  [attr.aria-label]="showPass() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  [attr.aria-pressed]="showPass()"
                  class="absolute inset-y-0 right-0 flex items-center px-2.5 text-xs font-medium text-neutral-500 hover:text-neutral-800"
                >
                  {{ showPass() ? 'Ocultar' : 'Ver' }}
                </button>
              </div>
              @if (passError(); as err) {
                <p id="adm-pass-error" class="mt-1 text-xs text-red-600">
                  <span role="img" aria-label="Error">⚠</span> {{ err }}
                </p>
              }
            </div>

            <div>
              <label for="adm-confirm" class="block text-sm font-medium text-neutral-700">
                Confirmar contraseña <span class="text-red-600" aria-hidden="true">*</span>
              </label>
              <span id="adm-confirm-hint" class="mt-0.5 block text-xs text-neutral-500">
                Repite la contraseña inicial.
              </span>
              <input
                id="adm-confirm"
                [type]="showPass() ? 'text' : 'password'"
                autocomplete="new-password"
                [minLength]="minPass"
                [maxLength]="maxPass"
                required
                [value]="confirmarContrasena()"
                (input)="onFieldChange('confirmar', $any($event.target).value)"
                (blur)="confirmTouched.set(true)"
                [attr.aria-invalid]="confirmError() ? 'true' : 'false'"
                [attr.aria-describedby]="confirmError() ? 'adm-confirm-hint adm-confirm-error' : 'adm-confirm-hint'"
                class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
                [class]="confirmError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
              />
              @if (confirmError(); as err) {
                <p id="adm-confirm-error" class="mt-1 text-xs text-red-600">
                  <span role="img" aria-label="Error">⚠</span> {{ err }}
                </p>
              }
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
              {{ submitting() ? 'Creando…' : 'Crear administrador' }}
            </button>
          </footer>
        </form>
      }
    </dialog>
  `,
})
export class NuevoAdministradorDialogComponent {
  private readonly injector = inject(Injector);
  private readonly api = inject(UsuariosAdminService);
  private readonly toast = inject(ToastService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly created = output<UsuarioAdminItemDto>();

  protected readonly maxNombre = MAX_NOMBRE;
  protected readonly maxEmail = MAX_EMAIL;
  protected readonly minPass = MIN_PASS;
  protected readonly maxPass = MAX_PASS;

  protected readonly openState = signal(false);
  protected readonly submitting = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly submitAttempted = signal(false);
  protected readonly showPass = signal(false);

  protected readonly nombres = signal('');
  protected readonly apellidos = signal('');
  protected readonly correo = signal('');
  protected readonly telefono = signal('');
  protected readonly contrasena = signal('');
  protected readonly confirmarContrasena = signal('');

  protected readonly nombresTouched = signal(false);
  protected readonly apellidosTouched = signal(false);
  protected readonly correoTouched = signal(false);
  protected readonly telefonoTouched = signal(false);
  protected readonly passTouched = signal(false);
  protected readonly confirmTouched = signal(false);

  private pressedOutside = false;

  protected readonly nombresError = computed(() => {
    if (!this.nombresTouched() && !this.submitAttempted()) return null;
    const val = this.nombres().trim();
    if (!val) return 'Los nombres son obligatorios.';
    if (val.length > MAX_NOMBRE) return `Máximo ${MAX_NOMBRE} caracteres.`;
    return null;
  });

  protected readonly apellidosError = computed(() => {
    if (!this.apellidosTouched() && !this.submitAttempted()) return null;
    const val = this.apellidos().trim();
    if (!val) return 'Los apellidos son obligatorios.';
    if (val.length > MAX_NOMBRE) return `Máximo ${MAX_NOMBRE} caracteres.`;
    return null;
  });

  protected readonly correoError = computed(() => {
    if (!this.correoTouched() && !this.submitAttempted()) return null;
    const val = this.correo().trim();
    if (!val) return 'El correo electrónico es obligatorio.';
    if (!EMAIL_REGEX.test(val)) return 'Ingresa un correo con formato válido.';
    if (val.length > MAX_EMAIL) return `Máximo ${MAX_EMAIL} caracteres.`;
    return null;
  });

  protected readonly telefonoError = computed(() => {
    if (!this.telefonoTouched() && !this.submitAttempted()) return null;
    const val = this.telefono().trim();
    if (!val) return 'El teléfono es obligatorio.';
    if (!E164_REGEX.test(val)) return 'Usa formato E.164 válido (ej. +593991112233).';
    return null;
  });

  protected readonly passError = computed(() => {
    if (!this.passTouched() && !this.submitAttempted()) return null;
    const val = this.contrasena();
    if (!val) return 'La contraseña es obligatoria.';
    if (val.length < MIN_PASS) return `Debe tener al menos ${MIN_PASS} caracteres.`;
    if (val.length > MAX_PASS) return `Máximo ${MAX_PASS} caracteres.`;
    return null;
  });

  protected readonly confirmError = computed(() => {
    if (!this.confirmTouched() && !this.submitAttempted()) return null;
    const val = this.confirmarContrasena();
    if (!val) return 'Confirma la contraseña.';
    if (val !== this.contrasena()) return 'Las contraseñas no coinciden.';
    return null;
  });

  open(): void {
    this.openState.set(true);
    this.submitting.set(false);
    this.serverError.set(null);
    this.submitAttempted.set(false);
    this.showPass.set(false);

    this.nombres.set('');
    this.apellidos.set('');
    this.correo.set('');
    this.telefono.set('');
    this.contrasena.set('');
    this.confirmarContrasena.set('');

    this.nombresTouched.set(false);
    this.apellidosTouched.set(false);
    this.correoTouched.set(false);
    this.telefonoTouched.set(false);
    this.passTouched.set(false);
    this.confirmTouched.set(false);

    const dlg = this.dialog().nativeElement;
    dlg.returnValue = '';
    dlg.showModal();
    afterNextRender(
      () => dlg.querySelector<HTMLElement>('#adm-nombres')?.focus(),
      { injector: this.injector },
    );
  }

  protected onFieldChange(
    field: 'nombres' | 'apellidos' | 'correo' | 'telefono' | 'contrasena' | 'confirmar',
    value: string,
  ): void {
    if (field === 'nombres') this.nombres.set(value);
    else if (field === 'apellidos') this.apellidos.set(value);
    else if (field === 'correo') this.correo.set(value);
    else if (field === 'telefono') this.telefono.set(value);
    else if (field === 'contrasena') this.contrasena.set(value);
    else this.confirmarContrasena.set(value);

    if (this.serverError()) this.serverError.set(null);
  }

  protected onClosed(): void {
    this.dialog().nativeElement.returnValue = '';
    this.openState.set(false);
  }

  protected onPointerDown(event: PointerEvent): void {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    this.pressedOutside = this.isOutsideDialog(event);
  }

  protected onPointerUp(event: PointerEvent): void {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    if (this.pressedOutside && this.isOutsideDialog(event) && !this.submitting()) {
      this.dialog().nativeElement.close();
    }
    this.pressedOutside = false;
  }

  private isOutsideDialog(event: PointerEvent): boolean {
    const r = this.dialog().nativeElement.getBoundingClientRect();
    return (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    );
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.submitting()) return;

    this.submitAttempted.set(true);
    this.serverError.set(null);

    const dlg = this.dialog().nativeElement;
    if (this.nombresError()) {
      dlg.querySelector<HTMLElement>('#adm-nombres')?.focus();
      return;
    }
    if (this.apellidosError()) {
      dlg.querySelector<HTMLElement>('#adm-apellidos')?.focus();
      return;
    }
    if (this.correoError()) {
      dlg.querySelector<HTMLElement>('#adm-correo')?.focus();
      return;
    }
    if (this.telefonoError()) {
      dlg.querySelector<HTMLElement>('#adm-telefono')?.focus();
      return;
    }
    if (this.passError()) {
      dlg.querySelector<HTMLElement>('#adm-pass')?.focus();
      return;
    }
    if (this.confirmError()) {
      dlg.querySelector<HTMLElement>('#adm-confirm')?.focus();
      return;
    }

    const payload: CrearAdministradorDto = {
      nombres: this.nombres().trim(),
      apellidos: this.apellidos().trim(),
      correo: this.correo().trim(),
      telefono: this.telefono().trim(),
      contrasena: this.contrasena(),
    };

    this.submitting.set(true);
    this.api.crearAdministrador(payload).subscribe({
      next: (createdAdmin) => {
        this.submitting.set(false);
        dlg.close();
        this.toast.success(
          `Administrador ${createdAdmin.nombres} ${createdAdmin.apellidos} creado correctamente.`,
        );
        this.created.emit(createdAdmin);
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        if (err instanceof HttpErrorResponse && err.status === 409) {
          const msg = extractErrorMessage(
            err,
            'El correo electrónico o el teléfono ya están registrados en la plataforma.',
          );
          this.serverError.set(msg);
          this.toast.error(msg);
          const lower = msg.toLowerCase();
          const targetId = lower.includes('tel') ? '#adm-telefono' : '#adm-correo';
          dlg.querySelector<HTMLElement>(targetId)?.focus();
          return;
        }
        const msg = extractErrorMessage(err, 'No se pudo crear el administrador.');
        this.serverError.set(msg);
        this.toast.error(msg);
      },
    });
  }
}
