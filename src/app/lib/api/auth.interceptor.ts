import {
  HttpContext,
  HttpContextToken,
  HttpErrorResponse,
  type HttpInterceptorFn,
  type HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { AUTH_TOKENS } from './auth-tokens';

const SKIP_AUTH = new HttpContextToken(() => false);

/** For the public endpoints: no token and no refresh when they answer 401. */
export const withoutAuth = () => new HttpContext().set(SKIP_AUTH, true);

const withToken = (request: HttpRequest<unknown>, token: string) =>
  request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

/** Adds the access token and, when it expired, renews it once and repeats the request. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.context.get(SKIP_AUTH) || !request.url.startsWith('/api/')) return next(request);

  const tokens = inject(AUTH_TOKENS);
  return from(tokens.validAccessToken()).pipe(
    switchMap((token) =>
      next(withToken(request, token)).pipe(
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 401
            ? from(tokens.refresh(token)).pipe(
                switchMap((renewed) => next(withToken(request, renewed))),
              )
            : throwError(() => error),
        ),
      ),
    ),
  );
};
