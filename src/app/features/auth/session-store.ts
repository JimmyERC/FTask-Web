import { computed, inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';
import { fromEvent } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiError } from '@lib/api/api-error';
import type { AuthTokens } from '@lib/api/auth-tokens';
import { exclusively } from '@lib/locks';
import { isRecord, readStored, writeStored } from '@lib/storage';
import { AuthApi } from './auth-api';
import type { StoredSession, TokenResponse } from './auth.types';

const KEY = 'ftask.session';
const OWNER_KEY = 'ftask.owner';
/** Data of one account: the timer and the sessions waiting to be sent. */
const USER_PREFIX = 'ftask.user.';
const RENEW_BEFORE_MS = 30_000;

const isSession = (value: unknown): value is StoredSession =>
  isRecord(value) &&
  typeof value['accessToken'] === 'string' &&
  typeof value['refreshToken'] === 'string' &&
  typeof value['accessExpiresAt'] === 'number' &&
  typeof value['refreshExpiresAt'] === 'number';

/** The user id inside the access token. */
function ownerOf(accessToken: string): string {
  try {
    const payload = accessToken.split('.')[1].replaceAll('-', '+').replaceAll('_', '/');
    const claims: unknown = JSON.parse(atob(payload));
    return isRecord(claims) && typeof claims['sub'] === 'string' ? claims['sub'] : '';
  } catch {
    return '';
  }
}

/** `volver` comes from the address bar, so only paths of this app are accepted. */
const safePath = (path: string | undefined) =>
  path && /^\/(?![/\\])/.test(path) ? path : '/enfoque';

const readSession = () => readStored(KEY, isSession);

/**
 * The session of this browser, shared by all its tabs.
 *
 * The API rotates the refresh token and closes every session when an old one comes
 * back, so only one tab renews at a time and the rest reuse what it stored.
 */
@Service()
export class SessionStore implements AuthTokens {
  private readonly api = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly session = signal(readSession());

  readonly isAuthenticated = computed(() => {
    const session = this.session();
    return !!session && session.refreshExpiresAt > Date.now();
  });

  constructor() {
    fromEvent<StorageEvent>(window, 'storage')
      .pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event.key !== KEY && event.key !== null) return;
        const hadSession = !!this.session();
        this.session.set(readSession());
        // Another tab signed out: this one must not keep showing private data.
        if (hadSession && !this.session()) location.assign('/acceso');
      });
  }

  /** Opens the session after a login and goes to the page the user wanted. */
  async enter(tokens: TokenResponse, path?: string): Promise<void> {
    const owner = ownerOf(tokens.accessToken);
    const previous = readStored(OWNER_KEY, (value): value is string => typeof value === 'string');
    writeStored(OWNER_KEY, owner);
    this.keep(tokens);
    if (previous !== null && previous !== owner) {
      // Somebody else used this browser: nothing of theirs may stay, not even in memory.
      this.clearUserData();
      location.assign(safePath(path));
      return;
    }
    await this.router.navigateByUrl(safePath(path));
  }

  private keep(tokens: TokenResponse): void {
    this.save({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessExpiresAt: Date.now() + tokens.expiresIn * 1000,
      refreshExpiresAt: Date.now() + tokens.refreshExpiresIn * 1000,
    });
  }

  async end(): Promise<void> {
    const session = this.session();
    this.forget();
    this.clearUserData();
    if (session) await this.api.logout(session.refreshToken).catch(() => undefined);
    // A full load drops every value the app had in memory.
    location.assign('/acceso');
  }

  /** The API closed the sessions itself, as it does after a password change. */
  forget(): void {
    this.save(null);
  }

  async validAccessToken(): Promise<string> {
    const session = this.session();
    if (!session) return this.expire();
    return session.accessExpiresAt - RENEW_BEFORE_MS > Date.now()
      ? session.accessToken
      : this.refresh(session.accessToken);
  }

  refresh(rejected: string): Promise<string> {
    return exclusively('ftask.refresh', async () => {
      const latest = readSession() ?? this.session();
      if (!latest) return this.expire();
      if (latest.accessToken !== rejected) {
        this.session.set(latest);
        return latest.accessToken;
      }
      try {
        const tokens = await this.api.refresh(latest.refreshToken);
        this.keep(tokens);
        return tokens.accessToken;
      } catch (error) {
        // Without connection the session is still good; only a rejection ends it.
        if (error instanceof ApiError && error.status === 401) return this.expire();
        throw error;
      }
    });
  }

  private clearUserData(): void {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(USER_PREFIX)) localStorage.removeItem(key);
    }
  }

  private expire(): never {
    const wasOpen = !!this.session();
    this.forget();
    if (wasOpen) {
      void this.router.navigate(['/acceso'], {
        queryParams: { motivo: 'sesion', volver: this.router.url },
      });
    }
    throw new ApiError('Tu sesión terminó. Vuelve a entrar.', 401);
  }

  private save(session: StoredSession | null): void {
    writeStored(KEY, session);
    this.session.set(session);
  }
}
