import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { withoutAuth } from '@lib/api/auth.interceptor';
import type { Credentials, EmailCode, Registration, TokenResponse } from './auth.types';

/** The public endpoints of the API: none of them needs a session. */
@Service()
export class AuthApi {
  private readonly http = inject(HttpClient);

  register(registration: Registration): Promise<unknown> {
    return this.post('register', registration);
  }

  verifyEmail(code: EmailCode): Promise<unknown> {
    return this.post('verify-email', code);
  }

  resendVerification(email: string): Promise<unknown> {
    return this.post('verify-email/resend', { email });
  }

  login(credentials: Credentials): Promise<TokenResponse> {
    return this.post('login', credentials);
  }

  requestLoginCode(email: string): Promise<unknown> {
    return this.post('login/otp/request', { email });
  }

  loginWithCode(code: EmailCode): Promise<TokenResponse> {
    return this.post('login/otp/verify', code);
  }

  refresh(refreshToken: string): Promise<TokenResponse> {
    return this.post('refresh', { refreshToken });
  }

  logout(refreshToken: string): Promise<unknown> {
    return this.post('logout', { refreshToken });
  }

  private post<T>(path: string, body: unknown): Promise<T> {
    return firstValueFrom(
      this.http.post<T>(`/api/v1/auth/${path}`, body, { context: withoutAuth() }),
    );
  }
}
