import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ApiError } from '@lib/api/api-error';
import { AuthApi } from './auth-api';
import type { TokenResponse } from './auth.types';
import { SessionStore } from './session-store';

const answer = (accessToken: string): TokenResponse => ({
  accessToken,
  tokenType: 'Bearer',
  expiresIn: 3600,
  refreshToken: `refresh-${accessToken}`,
  refreshExpiresIn: 86_400,
});

function store(accessToken: string, accessExpiresAt: number): void {
  localStorage.setItem(
    'ftask.session',
    JSON.stringify({
      accessToken,
      refreshToken: `refresh-${accessToken}`,
      accessExpiresAt,
      refreshExpiresAt: Date.now() + 86_400_000,
    }),
  );
}

describe('SessionStore', () => {
  const api = { refresh: vi.fn(), logout: vi.fn() };

  beforeEach(() => {
    localStorage.clear();
    api.refresh.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: AuthApi, useValue: api },
      ],
    });
  });

  it('renews only once when several requests are rejected together', async () => {
    store('a', Date.now() + 3_600_000);
    api.refresh.mockResolvedValue(answer('b'));
    const session = TestBed.inject(SessionStore);
    const tokens = await Promise.all([1, 2, 3].map(() => session.refresh('a')));
    expect(tokens).toEqual(['b', 'b', 'b']);
    expect(api.refresh).toHaveBeenCalledExactlyOnceWith('refresh-a');
  });

  it('uses the tokens another tab already renewed', async () => {
    store('a', Date.now() + 3_600_000);
    const session = TestBed.inject(SessionStore);
    store('b', Date.now() + 3_600_000);
    await expect(session.refresh('a')).resolves.toBe('b');
    expect(api.refresh).not.toHaveBeenCalled();
  });

  it('renews before the token expires', async () => {
    store('a', Date.now() + 5_000);
    api.refresh.mockResolvedValue(answer('b'));
    await expect(TestBed.inject(SessionStore).validAccessToken()).resolves.toBe('b');
  });

  it('keeps the session without connection and ends it when the API rejects it', async () => {
    store('a', 0);
    const session = TestBed.inject(SessionStore);
    api.refresh.mockRejectedValueOnce(new ApiError('', 0));
    await expect(session.refresh('a')).rejects.toMatchObject({ status: 0 });
    expect(session.isAuthenticated()).toBe(true);

    api.refresh.mockRejectedValueOnce(new ApiError('', 401));
    await expect(session.refresh('a')).rejects.toMatchObject({ status: 401 });
    expect(session.isAuthenticated()).toBe(false);
  });

  it.each([
    ['/semana', '/semana'],
    ['//evil.example', '/enfoque'],
    ['https://evil.example', '/enfoque'],
    ['/\\evil.example', '/enfoque'],
    [undefined, '/enfoque'],
  ])('after signing in with volver=%s goes to %s', async (path, expected) => {
    await TestBed.inject(SessionStore).enter(answer('a'), path);
    expect(TestBed.inject(Router).url).toBe(expected);
  });
});
