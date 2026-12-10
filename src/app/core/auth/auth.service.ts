import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  Observable,
  catchError,
  finalize,
  map,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CambiarContrasenaAdminDto,
  ConfirmarCorreoDto,
  MensajeAuthDto,
  RecuperarContrasenaAdminDto,
  RestablecerContrasenaAdminDto,
  VerificacionCorreoSolicitadaDto,
} from '../models/admin.models';
import {
  ADMIN_ROLE,
  AdminLoginDto,
  RefreshDto,
  TokensDto,
  UsuarioPerfilDto,
} from './auth.models';

const ACCESS_TOKEN_KEY = 'innova_admin_access_token';
const REFRESH_TOKEN_KEY = 'innova_admin_refresh_token';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = environment.apiUrl;

  private readonly _currentUser = signal<UsuarioPerfilDto | null>(null);
  private readonly _isLoading = signal<boolean>(false);

  private refreshInFlight$: Observable<TokensDto> | null = null;
  private profileHydration$: Observable<boolean> | null = null;

  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly isAuthenticated = computed(
    () => this._currentUser() !== null && this._currentUser()?.rol === ADMIN_ROLE,
  );

  getAccessToken(): string | null {
    return this.readStorage(ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return this.readStorage(REFRESH_TOKEN_KEY);
  }

  login(correo: string, contrasena: string): Observable<UsuarioPerfilDto> {
    this._isLoading.set(true);
    const payload: AdminLoginDto = { correo: correo.trim(), contrasena };

    return this.http.post<TokensDto>(`${this.apiUrl}/auth/admin/login`, payload).pipe(
      tap((tokens) => this.saveTokens(tokens)),
      switchMap(() => this.loadProfile()),
      switchMap((profile) => {
        if (profile.rol !== ADMIN_ROLE) {
          this.clearSession();
          return throwError(
            () =>
              new HttpErrorResponse({
                status: 403,
                statusText: 'Forbidden',
                error: {
                  message: 'Acceso denegado: tu cuenta no tiene rol de administrador.',
                },
              }),
          );
        }
        return of(profile);
      }),
      catchError((error) => {
        this.clearSession();
        return throwError(() => error);
      }),
      finalize(() => this._isLoading.set(false)),
    );
  }

  refresh(): Observable<TokensDto> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            statusText: 'Unauthorized',
            error: { message: 'No existe un refresh token disponible.' },
          }),
      );
    }

    const payload: RefreshDto = { refreshToken };
    this.refreshInFlight$ = this.http
      .post<TokensDto>(`${this.apiUrl}/auth/refresh`, payload)
      .pipe(
        tap((tokens) => this.saveTokens(tokens)),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay(1),
      );

    return this.refreshInFlight$;
  }

  loadProfile(): Observable<UsuarioPerfilDto> {
    return this.http.get<UsuarioPerfilDto>(`${this.apiUrl}/auth/me`).pipe(
      tap((profile) => {
        if (profile.rol === ADMIN_ROLE) {
          this._currentUser.set(profile);
        } else {
          this._currentUser.set(null);
        }
      }),
    );
  }

  ensureSessionLoaded(): Observable<boolean> {
    if (this.isAuthenticated()) {
      return of(true);
    }

    if (!this.getAccessToken() && !this.getRefreshToken()) {
      return of(false);
    }

    if (this.profileHydration$) {
      return this.profileHydration$;
    }

    this._isLoading.set(true);
    this.profileHydration$ = this.loadProfile().pipe(
      map((profile) => {
        if (profile.rol === ADMIN_ROLE) {
          return true;
        }
        this.clearSession();
        return false;
      }),
      catchError(() => {
        this.clearSession();
        return of(false);
      }),
      finalize(() => {
        this._isLoading.set(false);
        this.profileHydration$ = null;
      }),
      shareReplay(1),
    );

    return this.profileHydration$;
  }

  cambiarContrasena(body: CambiarContrasenaAdminDto): Observable<MensajeAuthDto> {
    return this.http.patch<MensajeAuthDto>(`${this.apiUrl}/auth/admin/cambiar-contrasena`, body);
  }

  recuperarContrasena(body: RecuperarContrasenaAdminDto): Observable<MensajeAuthDto> {
    return this.http.post<MensajeAuthDto>(`${this.apiUrl}/auth/admin/recuperar-contrasena`, {
      correo: body.correo.trim(),
    });
  }

  restablecerContrasena(body: RestablecerContrasenaAdminDto): Observable<MensajeAuthDto> {
    return this.http.post<MensajeAuthDto>(`${this.apiUrl}/auth/admin/restablecer-contrasena`, {
      correo: body.correo.trim(),
      codigo: body.codigo.trim(),
      nuevaContrasena: body.nuevaContrasena,
    });
  }

  solicitarVerificacionCorreo(): Observable<VerificacionCorreoSolicitadaDto> {
    return this.http.post<VerificacionCorreoSolicitadaDto>(
      `${this.apiUrl}/usuarios/correo/solicitar-verificacion`,
      {},
    );
  }

  confirmarCorreo(body: ConfirmarCorreoDto): Observable<UsuarioPerfilDto> {
    return this.http
      .post<UsuarioPerfilDto>(`${this.apiUrl}/usuarios/correo/confirmar`, {
        codigo: body.codigo.trim(),
      })
      .pipe(
        tap((profile) => {
          if (profile.rol === ADMIN_ROLE) {
            this._currentUser.set(profile);
          }
        }),
      );
  }

  logout(): void {
    this.clearSession();
    void this.router.navigate(['/login']);
  }

  private saveTokens(tokens: TokensDto): void {
    this.writeStorage(ACCESS_TOKEN_KEY, tokens.accessToken);
    this.writeStorage(REFRESH_TOKEN_KEY, tokens.refreshToken);
  }

  private clearSession(): void {
    this.removeStorage(ACCESS_TOKEN_KEY);
    this.removeStorage(REFRESH_TOKEN_KEY);
    this._currentUser.set(null);
  }

  private readStorage(key: string): string | null {
    try {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: string): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  private removeStorage(key: string): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }
}
