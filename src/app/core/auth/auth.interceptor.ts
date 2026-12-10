import {
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

const RETRIED_AFTER_REFRESH = new HttpContextToken<boolean>(() => false);

const EXCLUDED_AUTH_PATHS = [
  '/auth/admin/login',
  '/auth/refresh',
  '/auth/admin/recuperar-contrasena',
  '/auth/admin/restablecer-contrasena',
] as const;

function isExcludedAuthEndpoint(url: string): boolean {
  return EXCLUDED_AUTH_PATHS.some((path) => url.startsWith(`${environment.apiUrl}${path}`));
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const authService = inject(AuthService);
  const excluded = isExcludedAuthEndpoint(req.url);
  const accessToken = authService.getAccessToken();

  const authReq =
    !excluded && accessToken
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${accessToken}`,
          },
        })
      : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        !(error instanceof HttpErrorResponse) ||
        error.status !== 401 ||
        excluded ||
        req.context.get(RETRIED_AFTER_REFRESH)
      ) {
        return throwError(() => error);
      }

      return authService.refresh().pipe(
        switchMap((tokens) => {
          const retriedReq = req.clone({
            context: req.context.set(RETRIED_AFTER_REFRESH, true),
            setHeaders: {
              Authorization: `Bearer ${tokens.accessToken}`,
            },
          });
          return next(retriedReq);
        }),
        catchError((refreshError) => {
          authService.logout();
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
