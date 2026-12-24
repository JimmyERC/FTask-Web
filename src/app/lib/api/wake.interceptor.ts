import { HttpResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap, tap } from 'rxjs';
import { ApiWake } from './api-wake';

/** Last link of the chain: holds each API request until the API is awake. */
export const wakeInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);
  const wake = inject(ApiWake);
  return from(wake.ready()).pipe(
    switchMap(() => next(request)),
    tap((event) => {
      if (event instanceof HttpResponse) wake.answered();
    }),
  );
};
