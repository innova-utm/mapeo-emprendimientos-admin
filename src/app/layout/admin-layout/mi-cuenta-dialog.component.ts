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
import { AuthService } from '../../core/auth/auth.service';
import { extractErrorMessage } from '../../core/services/admin-api.util';
import { ToastService } from '../../core/services/toast.service';

const CODE_REGEX = /^\d{6}$/;
const MIN_PASS = 8;
const MAX_PASS = 128;

/** Modal nativo <dialog> de Seguridad de Mi Cuenta (verificación de correo y cambio de contraseña). */
@Component({
  selector: 'app-mi-cuenta-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="app-dialog"
      closedby="any"
      aria-labelledby="mi-cuenta-title"
      (close)="onClosed()"
      (pointerdown)="onPointerDown($event)"
      (pointerup)="onPointerUp($event)"
    >
      @if (openState()) {
        <div class="flex flex-col gap-5 p-5 sm:p-6">
          <header class="flex items-start justify-between gap-3 border-b border-neutral-200 pb-4">
            <div>
              <h1 id="mi-cuenta-title" class="text-lg font-semibold text-neutral-900">
                Seguridad de mi cuenta
              </h1>
              @if (currentUser(); as user) {
                <p class="mt-0.5 text-sm text-neutral-600">
                  {{ user.nombres }} {{ user.apellidos }}
                </p>
              }
            </div>
            <button
              type="button"
              autofocus
              (click)="dialog.close()"
              [disabled]="busy()"
              aria-label="Cerrar ventana"
              class="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 disabled:opacity-50"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </header>

          <!-- Bloque 1: Verificación de correo -->
          <section aria-labelledby="sec-correo-heading" class="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 id="sec-correo-heading" class="text-sm font-semibold text-neutral-900">
                Verificación de correo
              </h2>
              @if (currentUser()?.correoVerificado) {
                <span class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20 ring-inset">
                  Verificado
                </span>
              } @else {
                <span class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-600/20 ring-inset">
                  Pendiente
                </span>
              }
            </div>

            <p class="mt-1.5 text-sm text-neutral-600">
              @if (currentUser()?.correo; as correo) {
                Correo registrado: <strong class="font-medium text-neutral-900">{{ correo }}</strong>
              } @else {
                Tu cuenta no tiene un correo electrónico registrado.
              }
            </p>

            @if (!currentUser()?.correoVerificado && currentUser()?.correo) {
              @if (verifyInfo(); as info) {
                <div class="mt-3 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
                  {{ info }}
                </div>
              }

              @if (verifyError(); as vErr) {
                <div role="alert" class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {{ vErr }}
                </div>
              }

              <div class="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  (click)="solicitarCodigo()"
                  [disabled]="sendingCode() || confirmingCode()"
                  class="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-50 disabled:opacity-50"
                >
                  {{ sendingCode() ? 'Enviando código…' : 'Enviar código de verificación' }}
                </button>
              </div>

              <form (submit)="confirmarCodigo($event)" novalidate class="mt-3 space-y-2">
                <div>
                  <label for="sec-codigo" class="block text-xs font-medium text-neutral-700">
                    Código de verificación (6 dígitos)
                  </label>
                  <span id="sec-codigo-hint" class="mt-0.5 block text-xs text-neutral-500">
                    Ingresa el código de 6 dígitos enviado a tu correo.
                  </span>
                  <div class="mt-1 flex gap-2">
                    <input
                      id="sec-codigo"
                      type="text"
                      inputmode="numeric"
                      autocomplete="one-time-code"
                      maxlength="6"
                      pattern="[0-9]{6}"
                      required
                      placeholder="123456"
                      [value]="codigo()"
                      (input)="onCodigoInput($any($event.target).value)"
                      (blur)="codigoTouched.set(true)"
                      [attr.aria-invalid]="codigoError() ? 'true' : 'false'"
                      [attr.aria-describedby]="codigoError() ? 'sec-codigo-hint sec-codigo-error' : 'sec-codigo-hint'"
                      class="block w-full rounded-lg border bg-white px-3 py-1.5 text-sm tracking-widest focus:border-primary"
                      [class]="codigoError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
                    />
                    <button
                      type="submit"
                      [disabled]="confirmingCode() || sendingCode()"
                      class="shrink-0 rounded-lg bg-accent px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-700 disabled:opacity-60"
                    >
                      {{ confirmingCode() ? 'Confirmando…' : 'Confirmar' }}
                    </button>
                  </div>
                  @if (codigoError(); as err) {
                    <p id="sec-codigo-error" class="mt-1 text-xs text-red-600">
                      <span role="img" aria-label="Error">⚠</span> {{ err }}
                    </p>
                  }
                </div>
              </form>
            }
          </section>

          <!-- Bloque 2: Cambiar contraseña -->
          <section aria-labelledby="sec-pass-heading" class="rounded-xl border border-neutral-200 bg-white p-4">
            <h2 id="sec-pass-heading" class="text-sm font-semibold text-neutral-900">
              Cambiar contraseña
            </h2>
            <p class="mt-0.5 text-xs text-neutral-500">
              Al actualizar tu contraseña se invalidarán los tokens de sesión previos.
            </p>

            @if (passServerError(); as pErr) {
              <div role="alert" class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {{ pErr }}
              </div>
            }

            <form (submit)="submitCambioContrasena($event)" novalidate class="mt-3 space-y-3">
              <div>
                <label for="sec-pass-actual" class="block text-xs font-medium text-neutral-700">
                  Contraseña actual <span class="text-red-600" aria-hidden="true">*</span>
                </label>
                <input
                  id="sec-pass-actual"
                  [type]="showPasswords() ? 'text' : 'password'"
                  autocomplete="current-password"
                  required
                  [value]="contrasenaActual()"
                  (input)="onPassField('actual', $any($event.target).value)"
                  (blur)="actualTouched.set(true)"
                  [attr.aria-invalid]="actualError() ? 'true' : 'false'"
                  [attr.aria-describedby]="actualError() ? 'sec-pass-actual-error' : null"
                  class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
                  [class]="actualError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
                />
                @if (actualError(); as err) {
                  <p id="sec-pass-actual-error" class="mt-1 text-xs text-red-600">
                    <span role="img" aria-label="Error">⚠</span> {{ err }}
                  </p>
                }
              </div>

              <div>
                <label for="sec-pass-nueva" class="block text-xs font-medium text-neutral-700">
                  Nueva contraseña <span class="text-red-600" aria-hidden="true">*</span>
                </label>
                <span id="sec-pass-nueva-hint" class="mt-0.5 block text-xs text-neutral-500">
                  Mínimo {{ minPass }} caracteres y distinta a la contraseña actual.
                </span>
                <div class="relative mt-1">
                  <input
                    id="sec-pass-nueva"
                    [type]="showPasswords() ? 'text' : 'password'"
                    autocomplete="new-password"
                    [minLength]="minPass"
                    [maxLength]="maxPass"
                    required
                    [value]="nuevaContrasena()"
                    (input)="onPassField('nueva', $any($event.target).value)"
                    (blur)="nuevaTouched.set(true)"
                    [attr.aria-invalid]="nuevaError() ? 'true' : 'false'"
                    [attr.aria-describedby]="nuevaError() ? 'sec-pass-nueva-hint sec-pass-nueva-error' : 'sec-pass-nueva-hint'"
                    class="block w-full rounded-lg border py-2 pr-14 pl-3 text-sm focus:border-primary"
                    [class]="nuevaError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
                  />
                  <button
                    type="button"
                    (click)="showPasswords.update((v) => !v)"
                    [attr.aria-label]="showPasswords() ? 'Ocultar contraseñas' : 'Mostrar contraseñas'"
                    [attr.aria-pressed]="showPasswords()"
                    class="absolute inset-y-0 right-0 flex items-center px-3 text-xs font-medium text-neutral-500 hover:text-neutral-800"
                  >
                    {{ showPasswords() ? 'Ocultar' : 'Ver' }}
                  </button>
                </div>
                @if (nuevaError(); as err) {
                  <p id="sec-pass-nueva-error" class="mt-1 text-xs text-red-600">
                    <span role="img" aria-label="Error">⚠</span> {{ err }}
                  </p>
                }
              </div>

              <div>
                <label for="sec-pass-confirm" class="block text-xs font-medium text-neutral-700">
                  Confirmar nueva contraseña <span class="text-red-600" aria-hidden="true">*</span>
                </label>
                <span id="sec-pass-confirm-hint" class="mt-0.5 block text-xs text-neutral-500">
                  Repite la nueva contraseña.
                </span>
                <input
                  id="sec-pass-confirm"
                  [type]="showPasswords() ? 'text' : 'password'"
                  autocomplete="new-password"
                  [minLength]="minPass"
                  [maxLength]="maxPass"
                  required
                  [value]="confirmarContrasena()"
                  (input)="onPassField('confirmar', $any($event.target).value)"
                  (blur)="confirmarTouched.set(true)"
                  [attr.aria-invalid]="confirmarError() ? 'true' : 'false'"
                  [attr.aria-describedby]="confirmarError() ? 'sec-pass-confirm-hint sec-pass-confirm-error' : 'sec-pass-confirm-hint'"
                  class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
                  [class]="confirmarError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
                />
                @if (confirmarError(); as err) {
                  <p id="sec-pass-confirm-error" class="mt-1 text-xs text-red-600">
                    <span role="img" aria-label="Error">⚠</span> {{ err }}
                  </p>
                }
              </div>

              <div class="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  (click)="dialog.close()"
                  [disabled]="busy()"
                  class="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  [disabled]="changingPassword()"
                  class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                >
                  {{ changingPassword() ? 'Actualizando…' : 'Actualizar contraseña' }}
                </button>
              </div>
            </form>
          </section>
        </div>
      }
    </dialog>
  `,
})
export class MiCuentaDialogComponent {
  private readonly injector = inject(Injector);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly currentUser = this.auth.currentUser;
  protected readonly minPass = MIN_PASS;
  protected readonly maxPass = MAX_PASS;

  protected readonly openState = signal(false);
  protected readonly showPasswords = signal(false);

  // Estado verificación de correo
  protected readonly sendingCode = signal(false);
  protected readonly confirmingCode = signal(false);
  protected readonly verifyInfo = signal<string | null>(null);
  protected readonly verifyError = signal<string | null>(null);
  protected readonly codigo = signal('');
  protected readonly codigoTouched = signal(false);
  protected readonly codigoAttempted = signal(false);

  // Estado cambio de contraseña
  protected readonly changingPassword = signal(false);
  protected readonly passServerError = signal<string | null>(null);
  protected readonly contrasenaActual = signal('');
  protected readonly nuevaContrasena = signal('');
  protected readonly confirmarContrasena = signal('');
  protected readonly actualTouched = signal(false);
  protected readonly nuevaTouched = signal(false);
  protected readonly confirmarTouched = signal(false);
  protected readonly passAttempted = signal(false);

  protected readonly busy = computed(
    () => this.sendingCode() || this.confirmingCode() || this.changingPassword(),
  );

  private pressedOutside = false;

  protected readonly codigoError = computed(() => {
    if (!this.codigoTouched() && !this.codigoAttempted()) return null;
    const val = this.codigo().trim();
    if (!val) return 'Ingresa el código de 6 dígitos.';
    if (!CODE_REGEX.test(val)) return 'El código debe tener exactamente 6 dígitos numéricos.';
    return null;
  });

  protected readonly actualError = computed(() => {
    if (!this.actualTouched() && !this.passAttempted()) return null;
    if (!this.contrasenaActual()) return 'Ingresa tu contraseña actual.';
    return null;
  });

  protected readonly nuevaError = computed(() => {
    if (!this.nuevaTouched() && !this.passAttempted()) return null;
    const val = this.nuevaContrasena();
    if (!val) return 'Ingresa la nueva contraseña.';
    if (val.length < MIN_PASS) return `Debe tener al menos ${MIN_PASS} caracteres.`;
    if (val.length > MAX_PASS) return `No puede superar ${MAX_PASS} caracteres.`;
    if (val === this.contrasenaActual()) {
      return 'La nueva contraseña debe ser diferente a la actual.';
    }
    return null;
  });

  protected readonly confirmarError = computed(() => {
    if (!this.confirmarTouched() && !this.passAttempted()) return null;
    const val = this.confirmarContrasena();
    if (!val) return 'Confirma la nueva contraseña.';
    if (val !== this.nuevaContrasena()) return 'Las contraseñas no coinciden.';
    return null;
  });

  open(): void {
    this.openState.set(true);
    this.showPasswords.set(false);

    this.sendingCode.set(false);
    this.confirmingCode.set(false);
    this.verifyInfo.set(null);
    this.verifyError.set(null);
    this.codigo.set('');
    this.codigoTouched.set(false);
    this.codigoAttempted.set(false);

    this.changingPassword.set(false);
    this.passServerError.set(null);
    this.contrasenaActual.set('');
    this.nuevaContrasena.set('');
    this.confirmarContrasena.set('');
    this.actualTouched.set(false);
    this.nuevaTouched.set(false);
    this.confirmarTouched.set(false);
    this.passAttempted.set(false);

    const dlg = this.dialog().nativeElement;
    dlg.returnValue = '';
    dlg.showModal();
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
    if (this.pressedOutside && this.isOutsideDialog(event) && !this.busy()) {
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

  protected onCodigoInput(value: string): void {
    this.codigo.set(value.replace(/\D/g, '').slice(0, 6));
    if (this.verifyError()) this.verifyError.set(null);
  }

  protected solicitarCodigo(): void {
    if (this.sendingCode()) return;
    this.sendingCode.set(true);
    this.verifyError.set(null);

    this.auth.solicitarVerificacionCorreo().subscribe({
      next: (res) => {
        this.sendingCode.set(false);
        const mins = Math.max(1, Math.round(res.expiraEnSegundos / 60));
        const info = `${res.mensaje} (Válido por ${mins} min).`;
        this.verifyInfo.set(info);
        this.toast.info(res.mensaje || 'Código de verificación enviado a tu correo.');
        const dlg = this.dialog().nativeElement;
        afterNextRender(
          () => dlg.querySelector<HTMLElement>('#sec-codigo')?.focus(),
          { injector: this.injector },
        );
      },
      error: (err: unknown) => {
        this.sendingCode.set(false);
        const msg = extractErrorMessage(err, 'No se pudo enviar el código de verificación.');
        this.verifyError.set(msg);
        this.toast.error(msg);
      },
    });
  }

  protected confirmarCodigo(event: Event): void {
    event.preventDefault();
    if (this.confirmingCode()) return;

    this.codigoAttempted.set(true);
    this.verifyError.set(null);

    if (this.codigoError()) {
      this.dialog().nativeElement.querySelector<HTMLElement>('#sec-codigo')?.focus();
      return;
    }

    this.confirmingCode.set(true);
    this.auth.confirmarCorreo({ codigo: this.codigo().trim() }).subscribe({
      next: () => {
        this.confirmingCode.set(false);
        this.codigo.set('');
        this.verifyInfo.set(null);
        this.toast.success('Correo electrónico verificado correctamente.');
      },
      error: (err: unknown) => {
        this.confirmingCode.set(false);
        const msg = extractErrorMessage(
          err,
          'Código incorrecto, expirado o bloqueado. Intenta nuevamente.',
        );
        this.verifyError.set(msg);
        this.toast.error(msg);
      },
    });
  }

  protected onPassField(field: 'actual' | 'nueva' | 'confirmar', value: string): void {
    if (field === 'actual') this.contrasenaActual.set(value);
    else if (field === 'nueva') this.nuevaContrasena.set(value);
    else this.confirmarContrasena.set(value);

    if (this.passServerError()) this.passServerError.set(null);
  }

  protected submitCambioContrasena(event: Event): void {
    event.preventDefault();
    if (this.changingPassword()) return;

    this.passAttempted.set(true);
    this.passServerError.set(null);

    const dlg = this.dialog().nativeElement;
    if (this.actualError()) {
      dlg.querySelector<HTMLElement>('#sec-pass-actual')?.focus();
      return;
    }
    if (this.nuevaError()) {
      dlg.querySelector<HTMLElement>('#sec-pass-nueva')?.focus();
      return;
    }
    if (this.confirmarError()) {
      dlg.querySelector<HTMLElement>('#sec-pass-confirm')?.focus();
      return;
    }

    this.changingPassword.set(true);
    this.auth
      .cambiarContrasena({
        contrasenaActual: this.contrasenaActual(),
        nuevaContrasena: this.nuevaContrasena(),
      })
      .subscribe({
        next: (res) => {
          this.changingPassword.set(false);
          this.contrasenaActual.set('');
          this.nuevaContrasena.set('');
          this.confirmarContrasena.set('');
          this.actualTouched.set(false);
          this.nuevaTouched.set(false);
          this.confirmarTouched.set(false);
          this.passAttempted.set(false);
          this.toast.success(res.mensaje || 'Contraseña actualizada correctamente.');
        },
        error: (err: unknown) => {
          this.changingPassword.set(false);
          const msg = extractErrorMessage(err, 'No se pudo actualizar la contraseña.');
          this.passServerError.set(msg);
          this.toast.error(msg);
        },
      });
  }
}
