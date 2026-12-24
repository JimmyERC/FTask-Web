import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { SessionStore } from './session-store';

export const signedIn: CanActivateFn = (_route, state) =>
  inject(SessionStore).isAuthenticated() ||
  inject(Router).createUrlTree(['/acceso'], { queryParams: { volver: state.url } });

export const signedOut: CanActivateFn = () =>
  !inject(SessionStore).isAuthenticated() || inject(Router).createUrlTree(['/enfoque']);
