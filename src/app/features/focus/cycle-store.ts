import { HttpClient } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom, fromEvent } from 'rxjs';
import { toApiError } from '@lib/api/api-error';
import { notifyError } from '@lib/feedback';
import { exclusively } from '@lib/locks';
import { isRecord, readStored, writeStored } from '@lib/storage';
import type { CompletedPomodoro, PomodoroCycle } from './focus.types';

const URL = '/api/v1/pomodoro/cycle';
const KEY = 'ftask.user.cycle';
const PENDING_KEY = 'ftask.user.pending-pomodoros';

/** Only until the API answers for the first time. */
const NEW_CYCLE: PomodoroCycle = {
  round: 1,
  interval: 4,
  nextBreak: 'SHORT',
  idleLimitMinutes: 30,
};

const isCycle = (value: unknown): value is PomodoroCycle =>
  isRecord(value) &&
  typeof value['round'] === 'number' &&
  typeof value['interval'] === 'number' &&
  typeof value['idleLimitMinutes'] === 'number' &&
  (value['nextBreak'] === 'SHORT' || value['nextBreak'] === 'LONG');

const isQueue = (value: unknown): value is CompletedPomodoro[] =>
  Array.isArray(value) &&
  value.every((item) => isRecord(item) && typeof item['endedAt'] === 'string');

const readCycle = () => readStored(KEY, isCycle) ?? NEW_CYCLE;
const readQueue = () => readStored(PENDING_KEY, isQueue) ?? [];

/**
 * Where the user is on the way to the long break. The API decides it; here is its last
 * answer, which also serves without connection.
 */
@Service()
export class CycleStore {
  private readonly http = inject(HttpClient);
  private readonly last = signal(readCycle());

  readonly cycle = this.last.asReadonly();

  constructor() {
    fromEvent<StorageEvent>(window, 'storage')
      .pipe(takeUntilDestroyed())
      .subscribe(({ key }) => {
        if (key === KEY) this.last.set(readCycle());
      });
  }

  /** Stored first, like the sessions: it is sent later if there is no connection. */
  complete(pomodoro: CompletedPomodoro): Promise<void> {
    writeStored(PENDING_KEY, [...readQueue(), pomodoro]);
    return this.refresh();
  }

  /** The place of a Pomodoro that starts now, so not for one already under way. */
  refresh(): Promise<void> {
    return exclusively('ftask.cycle', async () => {
      try {
        await this.sendPending();
        this.keep(await firstValueFrom(this.http.get<PomodoroCycle>(URL)));
      } catch {
        // The last answer is still good enough, and the next start asks again.
      }
    });
  }

  flush(): Promise<void> {
    return exclusively('ftask.cycle', () => this.sendPending().catch(() => undefined));
  }

  reset(): Promise<void> {
    return exclusively('ftask.cycle', async () => {
      await this.sendPending();
      this.keep(await firstValueFrom(this.http.post<PomodoroCycle>(`${URL}/reset`, null)));
    });
  }

  private async sendPending(): Promise<void> {
    for (let queue = readQueue(); queue.length; queue = readQueue()) {
      try {
        await firstValueFrom(this.http.post(`${URL}/completed`, queue[0]));
      } catch (error) {
        const { isTemporary, status } = toApiError(error);
        if (isTemporary || status === 401) throw error;
        // Rejected for good: keeping it would block the ones behind it.
        notifyError(error);
      }
      const rest = readQueue().slice(1);
      writeStored(PENDING_KEY, rest.length ? rest : null);
    }
  }

  private keep(cycle: PomodoroCycle): void {
    this.last.set(cycle);
    writeStored(KEY, cycle);
  }
}
