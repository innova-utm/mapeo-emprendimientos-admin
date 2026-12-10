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
import { AuthService } from '../../../core/auth/auth.service';
import { extractErrorMessage } from '../../../core/services/admin-api.util';
import { ToastService } from '../../../core/services/toast.service';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_REGEX = /^\d{6}$/;
const MIN_PASS = 8;
const MAX_PASS = 128;

/** Modal nativo <dialog> de recuperación de contraseña en 2 pasos para administradores. */
@Component({
  selector: 'app-recuperar-contrasena-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="app-dialog"
      closedby="any"
      aria-labelledby="rec-dialog-title"
      (close)="onClosed()"
      (pointerdown)="onPointerDown($event)"
      (pointerup)="onPointerUp($event)"
    >
      @if (openState()) {
        <div class="flex flex-col gap-4 p-5 sm:p-6">
          <header class="flex items-start justify-between gap-3">
            <div>
              <h1 id="rec-dialog-title" class="text-lg font-semibold text-neutral-900">
                Recuperar contraseña
              </h1>
              <p class="mt-1 text-sm text-neutral-600">
                @if (step() === 1) {
                  Paso 1 de 2 · Ingresa tu correo de administrador para recibir el código.
                } @else {
                  Paso 2 de 2 · Ingresa el código de 6 dígitos y define una nueva contraseña.
                }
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

          @if (step() === 1) {
            <form (submit)="submitPaso1($event)" novalidate class="flex flex-col gap-4">
              <div>
                <label for="rec-correo" class="block text-sm font-medium text-neutral-700">
                  Correo electrónico <span class="text-red-600" aria-hidden="true">*</span>
                </label>
                <span id="rec-correo-hint" class="mt-0.5 block text-xs text-neutral-500">
                  Formato: admin&#64;mapeo.local
                </span>
                <input
                  id="rec-correo"
                  type="email"
                  inputmode="email"
                  autocomplete="email"
                  maxlength="255"
                  required
                  autofocus
                  [value]="correo()"
                  (input)="onCorreoInput($any($event.target).value)"
                  (blur)="correoTouched.set(true)"
                  [attr.aria-invalid]="correoError() ? 'true' : 'false'"
                  [attr.aria-describedby]="correoError() ? 'rec-correo-hint rec-correo-error' : 'rec-correo-hint'"
                  class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
                  [class]="correoError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
                />
                @if (correoError(); as err) {
                  <p id="rec-correo-error" class="mt-1 text-xs text-red-600">
                    <span role="img" aria-label="Error">⚠</span> {{ err }}
                  </p>
                }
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
                  {{ submitting() ? 'Enviando…' : 'Enviar código' }}
                </button>
              </footer>
            </form>
          } @else {
            <div class="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
              <p>{{ infoMessage() }}</p>
              <p class="mt-1 text-xs text-sky-700">
                Correo: <strong class="font-semibold">{{ correo().trim() }}</strong>
                <button
                  type="button"
                  (click)="backToStep1()"
                  [disabled]="submitting()"
                  class="ml-2 font-medium underline hover:text-sky-950 disabled:opacity-50"
                >
                  Cambiar correo
                </button>
              </p>
            </div>

            <form (submit)="submitPaso2($event)" novalidate class="flex flex-col gap-4">
              <div>
                <label for="rec-codigo" class="block text-sm font-medium text-neutral-700">
                  Código de recuperación <span class="text-red-600" aria-hidden="true">*</span>
                </label>
                <span id="rec-codigo-hint" class="mt-0.5 block text-xs text-neutral-500">
                  Ingresa los 6 dígitos enviados a tu correo.
                </span>
                <input
                  id="rec-codigo"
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
                  [attr.aria-describedby]="codigoError() ? 'rec-codigo-hint rec-codigo-error' : 'rec-codigo-hint'"
                  class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm tracking-widest focus:border-primary"
                  [class]="codigoError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
                />
                @if (codigoError(); as err) {
                  <p id="rec-codigo-error" class="mt-1 text-xs text-red-600">
                    <span role="img" aria-label="Error">⚠</span> {{ err }}
                  </p>
                }
              </div>

              <div>
                <label for="rec-pass" class="block text-sm font-medium text-neutral-700">
                  Nueva contraseña <span class="text-red-600" aria-hidden="true">*</span>
                </label>
                <span id="rec-pass-hint" class="mt-0.5 block text-xs text-neutral-500">
                  Mínimo {{ minPass }} caracteres.
                </span>
                <div class="relative mt-1">
                  <input
                    id="rec-pass"
                    [type]="showPass() ? 'text' : 'password'"
                    autocomplete="new-password"
                    [minLength]="minPass"
                    [maxLength]="maxPass"
                    required
                    [value]="nuevaContrasena()"
                    (input)="onPassInput($any($event.target).value)"
                    (blur)="passTouched.set(true)"
                    [attr.aria-invalid]="passError() ? 'true' : 'false'"
                    [attr.aria-describedby]="passError() ? 'rec-pass-hint rec-pass-error' : 'rec-pass-hint'"
                    class="block w-full rounded-lg border py-2 pr-11 pl-3 text-sm focus:border-primary"
                    [class]="passError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
                  />
                  <button
                    type="button"
                    (click)="showPass.update((v) => !v)"
                    [attr.aria-label]="showPass() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                    [attr.aria-pressed]="showPass()"
                    class="absolute inset-y-0 right-0 flex items-center px-3 text-xs font-medium text-neutral-500 hover:text-neutral-800"
                  >
                    {{ showPass() ? 'Ocultar' : 'Ver' }}
                  </button>
                </div>
                @if (passError(); as err) {
                  <p id="rec-pass-error" class="mt-1 text-xs text-red-600">
                    <span role="img" aria-label="Error">⚠</span> {{ err }}
                  </p>
                }
              </div>

              <div>
                <label for="rec-confirm" class="block text-sm font-medium text-neutral-700">
                  Confirmar nueva contraseña <span class="text-red-600" aria-hidden="true">*</span>
                </label>
                <span id="rec-confirm-hint" class="mt-0.5 block text-xs text-neutral-500">
                  Debe coincidir con la nueva contraseña.
                </span>
                <input
                  id="rec-confirm"
                  [type]="showPass() ? 'text' : 'password'"
                  autocomplete="new-password"
                  [minLength]="minPass"
                  [maxLength]="maxPass"
                  required
                  [value]="confirmarContrasena()"
                  (input)="onConfirmInput($any($event.target).value)"
                  (blur)="confirmTouched.set(true)"
                  [attr.aria-invalid]="confirmError() ? 'true' : 'false'"
                  [attr.aria-describedby]="confirmError() ? 'rec-confirm-hint rec-confirm-error' : 'rec-confirm-hint'"
                  class="mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:border-primary"
                  [class]="confirmError() ? 'border-red-500 bg-red-50/40' : 'border-neutral-300'"
                />
                @if (confirmError(); as err) {
                  <p id="rec-confirm-error" class="mt-1 text-xs text-red-600">
                    <span role="img" aria-label="Error">⚠</span> {{ err }}
                  </p>
                }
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
                  {{ submitting() ? 'Restableciendo…' : 'Restablecer contraseña' }}
                </button>
              </footer>
            </form>
          }
        </div>
      }
    </dialog>
  `,
})
export class RecuperarContrasenaDialogComponent {
  private readonly injector = inject(Injector);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly recovered = output<string>();

  protected readonly minPass = MIN_PASS;
  protected readonly maxPass = MAX_PASS;

  protected readonly openState = signal(false);
  protected readonly step = signal<1 | 2>(1);
  protected readonly submitting = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly infoMessage = signal('');
  protected readonly showPass = signal(false);

  protected readonly correo = signal('');
  protected readonly correoTouched = signal(false);
  protected readonly step1Attempted = signal(false);

  protected readonly codigo = signal('');
  protected readonly codigoTouched = signal(false);
  protected readonly nuevaContrasena = signal('');
  protected readonly passTouched = signal(false);
  protected readonly confirmarContrasena = signal('');
  protected readonly confirmTouched = signal(false);
  protected readonly step2Attempted = signal(false);

  private pressedOutside = false;

  protected readonly correoError = computed(() => {
    if (!this.correoTouched() && !this.step1Attempted()) return null;
    const val = this.correo().trim();
    if (!val) return 'Ingresa tu correo electrónico.';
    if (!EMAIL_REGEX.test(val)) return 'Ingresa un correo con formato válido (ej. admin@mapeo.local).';
    return null;
  });

  protected readonly codigoError = computed(() => {
    if (!this.codigoTouched() && !this.step2Attempted()) return null;
    const val = this.codigo().trim();
    if (!val) return 'Ingresa el código de 6 dígitos.';
    if (!CODE_REGEX.test(val)) return 'El código debe contener exactamente 6 dígitos numéricos.';
    return null;
  });

  protected readonly passError = computed(() => {
    if (!this.passTouched() && !this.step2Attempted()) return null;
    const val = this.nuevaContrasena();
    if (!val) return 'Ingresa la nueva contraseña.';
    if (val.length < MIN_PASS) return `La contraseña debe tener al menos ${MIN_PASS} caracteres.`;
    if (val.length > MAX_PASS) return `La contraseña no puede superar ${MAX_PASS} caracteres.`;
    return null;
  });

  protected readonly confirmError = computed(() => {
    if (!this.confirmTouched() && !this.step2Attempted()) return null;
    const val = this.confirmarContrasena();
    if (!val) return 'Confirma la nueva contraseña.';
    if (val !== this.nuevaContrasena()) return 'Las contraseñas no coinciden.';
    return null;
  });

  open(initialEmail = ''): void {
    this.openState.set(true);
    this.step.set(1);
    this.submitting.set(false);
    this.serverError.set(null);
    this.infoMessage.set('');
    this.showPass.set(false);

    this.correo.set(initialEmail.trim());
    this.correoTouched.set(false);
    this.step1Attempted.set(false);

    this.codigo.set('');
    this.codigoTouched.set(false);
    this.nuevaContrasena.set('');
    this.passTouched.set(false);
    this.confirmarContrasena.set('');
    this.confirmTouched.set(false);
    this.step2Attempted.set(false);

    const dlg = this.dialog().nativeElement;
    dlg.returnValue = '';
    dlg.showModal();
    afterNextRender(
      () => dlg.querySelector<HTMLElement>('#rec-correo')?.focus(),
      { injector: this.injector },
    );
  }

  protected onCorreoInput(value: string): void {
    this.correo.set(value);
    if (this.serverError()) this.serverError.set(null);
  }

  protected onCodigoInput(value: string): void {
    this.codigo.set(value.replace(/\D/g, '').slice(0, 6));
    if (this.serverError()) this.serverError.set(null);
  }

  protected onPassInput(value: string): void {
    this.nuevaContrasena.set(value);
    if (this.serverError()) this.serverError.set(null);
  }

  protected onConfirmInput(value: string): void {
    this.confirmarContrasena.set(value);
    if (this.serverError()) this.serverError.set(null);
  }

  protected backToStep1(): void {
    this.step.set(1);
    this.serverError.set(null);
    this.step2Attempted.set(false);
    const dlg = this.dialog().nativeElement;
    afterNextRender(
      () => dlg.querySelector<HTMLElement>('#rec-correo')?.focus(),
      { injector: this.injector },
    );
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

  protected submitPaso1(event: Event): void {
    event.preventDefault();
    if (this.submitting()) return;

    this.step1Attempted.set(true);
    this.serverError.set(null);

    if (this.correoError()) {
      this.dialog().nativeElement.querySelector<HTMLElement>('#rec-correo')?.focus();
      return;
    }

    this.submitting.set(true);
    this.auth.recuperarContrasena({ correo: this.correo().trim() }).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.infoMessage.set(
          res.mensaje ||
            'Si el correo corresponde a una cuenta de administrador, recibirás un código de recuperación.',
        );
        this.step.set(2);
        const dlg = this.dialog().nativeElement;
        afterNextRender(
          () => dlg.querySelector<HTMLElement>('#rec-codigo')?.focus(),
          { injector: this.injector },
        );
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.serverError.set(
          extractErrorMessage(err, 'No se pudo enviar el código de recuperación. Intenta nuevamente.'),
        );
      },
    });
  }

  protected submitPaso2(event: Event): void {
    event.preventDefault();
    if (this.submitting()) return;

    this.step2Attempted.set(true);
    this.serverError.set(null);

    const dlg = this.dialog().nativeElement;
    if (this.codigoError()) {
      dlg.querySelector<HTMLElement>('#rec-codigo')?.focus();
      return;
    }
    if (this.passError()) {
      dlg.querySelector<HTMLElement>('#rec-pass')?.focus();
      return;
    }
    if (this.confirmError()) {
      dlg.querySelector<HTMLElement>('#rec-confirm')?.focus();
      return;
    }

    const emailTrim = this.correo().trim();
    this.submitting.set(true);
    this.auth
      .restablecerContrasena({
        correo: emailTrim,
        codigo: this.codigo().trim(),
        nuevaContrasena: this.nuevaContrasena(),
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          dlg.close();
          this.toast.success(
            res.mensaje || 'Contraseña restablecida correctamente. Ya puedes iniciar sesión.',
          );
          this.recovered.emit(emailTrim);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          this.serverError.set(
            extractErrorMessage(err, 'Código incorrecto, expirado o bloqueado. Intenta nuevamente.'),
          );
        },
      });
  }
}
