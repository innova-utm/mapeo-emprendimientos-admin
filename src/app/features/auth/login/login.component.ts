import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { RecuperarContrasenaDialogComponent } from './recuperar-contrasena-dialog.component';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RecuperarContrasenaDialogComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent implements OnDestroy {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  private readonly correoInput = viewChild<ElementRef<HTMLInputElement>>('correoInput');
  private readonly contrasenaInput = viewChild<ElementRef<HTMLInputElement>>('contrasenaInput');
  private readonly recuperarDialog = viewChild.required(RecuperarContrasenaDialogComponent);

  protected readonly isLoading = this.authService.isLoading;
  protected readonly showPassword = signal(false);
  protected readonly submitted = signal(false);
  protected readonly authError = signal<string | null>(null);
  protected readonly liveAnnouncement = signal('');

  protected readonly correoInvalid = signal(false);
  protected readonly contrasenaInvalid = signal(false);

  private announceTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly form = this.fb.group({
    correo: ['', [Validators.required, Validators.email]],
    contrasena: ['', [Validators.required]],
  });

  ngOnDestroy(): void {
    if (this.announceTimer !== null) {
      clearTimeout(this.announceTimer);
    }
  }

  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected openRecuperarContrasena(): void {
    this.recuperarDialog().open(this.form.controls.correo.value);
  }

  protected onPasswordRecovered(correo: string): void {
    if (correo) {
      this.form.controls.correo.setValue(correo);
      this.form.controls.contrasena.setValue('');
      this.contrasenaInput()?.nativeElement.focus();
    }
  }

  protected onFieldBlur(field: 'correo' | 'contrasena'): void {
    this.syncFieldValidity(field, true);
  }

  protected onFieldInput(field: 'correo' | 'contrasena'): void {
    if (this.authError()) {
      this.authError.set(null);
    }
    const isCurrentlyFlagged =
      field === 'correo' ? this.correoInvalid() : this.contrasenaInvalid();
    if (isCurrentlyFlagged || this.submitted()) {
      this.syncFieldValidity(field, false);
    }
  }

  protected correoErrorText(): string {
    const control = this.form.controls.correo;
    if (control.hasError('required')) {
      return 'Ingresa tu correo electrónico institucional.';
    }
    if (control.hasError('email')) {
      return 'Ingresa un correo electrónico con formato válido (ej. admin@mapeo.local).';
    }
    return '';
  }

  protected contrasenaErrorText(): string {
    const control = this.form.controls.contrasena;
    if (control.hasError('required')) {
      return 'Ingresa tu contraseña de administrador.';
    }
    return '';
  }

  protected onSubmit(): void {
    this.submitted.set(true);
    this.authError.set(null);
    this.form.markAllAsTouched();

    this.syncFieldValidity('correo', false);
    this.syncFieldValidity('contrasena', false);

    if (this.form.invalid) {
      if (this.form.controls.correo.invalid) {
        this.correoInput()?.nativeElement.focus();
      } else if (this.form.controls.contrasena.invalid) {
        this.contrasenaInput()?.nativeElement.focus();
      }
      return;
    }

    const { correo, contrasena } = this.form.getRawValue();
    this.authService.login(correo, contrasena).subscribe({
      next: () => {
        void this.router.navigate(['/dashboard']);
      },
      error: (err: unknown) => {
        this.authError.set(this.mapErrorMessage(err));
      },
    });
  }

  private syncFieldValidity(field: 'correo' | 'contrasena', announce: boolean): void {
    const control = this.form.controls[field];
    const el =
      field === 'correo'
        ? this.correoInput()?.nativeElement
        : this.contrasenaInput()?.nativeElement;

    const nativeUserInvalid = el?.matches?.(':user-invalid') ?? false;
    const isInvalid =
      nativeUserInvalid || (control.invalid && (control.touched || this.submitted()));

    if (field === 'correo') {
      this.correoInvalid.set(isInvalid);
    } else {
      this.contrasenaInvalid.set(isInvalid);
    }

    if (isInvalid && announce) {
      const label = field === 'correo' ? 'Correo electrónico' : 'Contraseña';
      const msg = field === 'correo' ? this.correoErrorText() : this.contrasenaErrorText();
      this.scheduleAnnouncement(`${label}: Error: ${msg}`);
    } else if (!isInvalid) {
      this.clearAnnouncement();
    }
  }

  private scheduleAnnouncement(text: string): void {
    this.clearAnnouncement();
    this.announceTimer = setTimeout(() => {
      this.liveAnnouncement.set(text);
    }, 500);
  }

  private clearAnnouncement(): void {
    if (this.announceTimer !== null) {
      clearTimeout(this.announceTimer);
      this.announceTimer = null;
    }
    this.liveAnnouncement.set('');
  }

  private mapErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.';
      }
      if (error.status === 401) {
        return 'Credenciales inválidas. Verifica tu correo y contraseña.';
      }
      if (error.status === 403) {
        const serverMsg = this.extractServerMessage(error);
        return (
          serverMsg ??
          'Acceso denegado. Tu cuenta no cuenta con permisos de administrador.'
        );
      }
      const serverMsg = this.extractServerMessage(error);
      if (serverMsg) {
        return serverMsg;
      }
    }
    return 'Ocurrió un error inesperado al iniciar sesión. Intenta nuevamente.';
  }

  private extractServerMessage(error: HttpErrorResponse): string | null {
    const body = error.error as { message?: string | string[] } | null;
    if (!body?.message) {
      return null;
    }
    return Array.isArray(body.message) ? body.message.join(' ') : body.message;
  }
}
