import { InjectionToken } from '@angular/core';

/** What the HTTP layer needs from the session. `features/auth` implements it. */
export interface AuthTokens {
  /** The current access token, renewed first if it is about to expire. */
  validAccessToken(): Promise<string>;
  /** Renews the session after `rejected` got a 401. */
  refresh(rejected: string): Promise<string>;
}

export const AUTH_TOKENS = new InjectionToken<AuthTokens>('AUTH_TOKENS');
