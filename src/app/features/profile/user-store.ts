import { HttpClient, httpResource } from '@angular/common/http';
import { computed, inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SessionStore } from '@features/auth/session-store';
import { deviceTimezone } from '@lib/dates';
import type { PasswordChange, ProfileChanges, User } from './profile.types';

const URL = '/api/v1/users/me';

/** The signed-in user, loaded once and shared by the shell and the pages. */
@Service()
export class UserStore {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionStore);

  readonly resource = httpResource<User>(() => (this.session.isAuthenticated() ? URL : undefined));
  readonly user = computed(() => (this.resource.hasValue() ? this.resource.value() : undefined));
  readonly timezone = computed(() => this.user()?.timezone ?? deviceTimezone());

  async update(changes: ProfileChanges): Promise<void> {
    this.resource.set(await firstValueFrom(this.http.patch<User>(URL, changes)));
  }

  async uploadPicture(file: File): Promise<void> {
    const body = new FormData();
    body.append('file', file);
    this.resource.set(await firstValueFrom(this.http.put<User>(`${URL}/profile-picture`, body)));
  }

  async removePicture(): Promise<void> {
    await firstValueFrom(this.http.delete(`${URL}/profile-picture`));
    this.resource.update((user) => user && { ...user, profilePictureUrl: null });
  }

  async changePassword(change: PasswordChange): Promise<void> {
    await firstValueFrom(this.http.put(`${URL}/password`, change));
  }
}
