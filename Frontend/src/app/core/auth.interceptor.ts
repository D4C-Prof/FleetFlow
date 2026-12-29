import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { API_GATEWAY_URL } from './api.config';
import { AuthService } from './services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_GATEWAY_URL)) {
    return next(req);
  }

  const auth = inject(AuthService);

  return from(auth.getValidToken()).pipe(
    switchMap((token) => {
      const authReq = token
        ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
        : req;
      return next(authReq);
    }),
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401) {
        auth.clearTokens();
        auth.authError.set('Your session expired or was rejected (HTTP 401). Please sign in again.');
      }
      return throwError(() => err);
    })
  );
};
