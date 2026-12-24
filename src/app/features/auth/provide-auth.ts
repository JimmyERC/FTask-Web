import {
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
} from '@angular/core';
import { AUTH_TOKENS } from '@lib/api/auth-tokens';
import { SessionStore } from './session-store';

/** Connects the session to the HTTP layer and keeps it in step with the other tabs. */
export function provideAuth(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: AUTH_TOKENS, useExisting: SessionStore },
    provideEnvironmentInitializer(() => void inject(SessionStore)),
  ]);
}
