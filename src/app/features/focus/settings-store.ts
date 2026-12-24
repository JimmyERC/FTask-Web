import { HttpClient, httpResource } from '@angular/common/http';
import { computed, inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SessionStore } from '@features/auth/session-store';
import { DEFAULT_SETTINGS, type PomodoroSettings, type SettingsChanges } from './focus.types';

const URL = '/api/v1/pomodoro/settings';

@Service()
export class SettingsStore {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionStore);

  readonly resource = httpResource<PomodoroSettings>(() =>
    this.session.isAuthenticated() ? URL : undefined,
  );
  /** The defaults while they load, so the timer can always start. */
  readonly settings = computed(() =>
    this.resource.hasValue() ? this.resource.value() : DEFAULT_SETTINGS,
  );

  async update(changes: SettingsChanges): Promise<void> {
    this.resource.set(await firstValueFrom(this.http.patch<PomodoroSettings>(URL, changes)));
  }
}
