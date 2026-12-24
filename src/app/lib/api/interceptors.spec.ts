import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ApiError } from './api-error';
import { authInterceptor, withoutAuth } from './auth.interceptor';
import { AUTH_TOKENS } from './auth-tokens';
import { errorInterceptor } from './error.interceptor';

describe('HTTP interceptors', () => {
  const tokens = {
    validAccessToken: vi.fn(() => Promise.resolve('old')),
    refresh: vi.fn(() => Promise.resolve('new')),
  };
  let http: HttpClient;
  let backend: HttpTestingController;
  const next = (url: string) => vi.waitFor(() => backend.expectOne(url));

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])),
        provideHttpClientTesting(),
        { provide: AUTH_TOKENS, useValue: tokens },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('renews the token after a 401 and repeats the request', async () => {
    const answer = firstValueFrom(http.get('/api/v1/tasks'));
    const first = await next('/api/v1/tasks');
    expect(first.request.headers.get('Authorization')).toBe('Bearer old');
    first.flush(null, { status: 401, statusText: 'Unauthorized' });

    const second = await next('/api/v1/tasks');
    expect(tokens.refresh).toHaveBeenCalledWith('old');
    expect(second.request.headers.get('Authorization')).toBe('Bearer new');
    second.flush(['task']);
    await expect(answer).resolves.toEqual(['task']);
  });

  it('gives up when the renewed token is rejected too', async () => {
    const answer = firstValueFrom(http.get('/api/v1/tasks')).catch((error: unknown) => error);
    const rejected = { status: 401, statusText: 'Unauthorized' };
    (await next('/api/v1/tasks')).flush(null, rejected);
    (await next('/api/v1/tasks')).flush(null, rejected);
    expect(await answer).toBeInstanceOf(ApiError);
    expect(tokens.refresh).toHaveBeenCalledTimes(1);
  });

  it('sends the public endpoints without a token', async () => {
    const answer = firstValueFrom(http.post('/api/v1/auth/login', {}, { context: withoutAuth() }));
    const request = backend.expectOne('/api/v1/auth/login');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
    await answer;
    expect(tokens.validAccessToken).not.toHaveBeenCalled();
  });

  it('never sends the token to another site', () => {
    http.get('https://example.com/data').subscribe();
    const request = backend.expectOne('https://example.com/data');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });
});
