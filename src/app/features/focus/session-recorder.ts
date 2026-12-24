import { HttpClient } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom, fromEvent } from 'rxjs';
import { toApiError } from '@lib/api/api-error';
import { notifyError } from '@lib/feedback';
import { exclusively } from '@lib/locks';
import { isRecord, readStored, writeStored } from '@lib/storage';
import type { SessionReport, SessionResult } from './focus.types';

const KEY = 'ftask.user.pending-sessions';

const isQueue = (value: unknown): value is SessionReport[] =>
  Array.isArray(value) &&
  value.every((item) => isRecord(item) && typeof item['taskId'] === 'string');

const readQueue = () => readStored(KEY, isQueue) ?? [];

/**
 * Sends the finished sessions. They are stored first, so a Pomodoro is not lost
 * when the connection drops or the API is still waking up.
 */
@Service()
export class SessionRecorder {
  private readonly http = inject(HttpClient);
  private readonly count = signal(readQueue().length);
  private readonly last = signal<SessionResult | null>(null);

  readonly pending = this.count.asReadonly();
  /** The last answer: how the task ended up after its session. */
  readonly recorded = this.last.asReadonly();

  constructor() {
    fromEvent(window, 'online')
      .pipe(takeUntilDestroyed())
      .subscribe(() => void this.flush());
  }

  record(report: SessionReport): Promise<void> {
    this.store([...readQueue(), report]);
    return this.flush();
  }

  flush(): Promise<void> {
    return exclusively('ftask.sessions', async () => {
      for (let queue = readQueue(); queue.length; queue = readQueue()) {
        const { taskId, ...body } = queue[0];
        try {
          this.last.set(
            await firstValueFrom(
              this.http.post<SessionResult>(`/api/v1/tasks/${taskId}/sessions`, body),
            ),
          );
        } catch (error) {
          const { isTemporary, status } = toApiError(error);
          if (isTemporary || status === 401) return;
          // The task is gone: keeping the session would block the ones behind it.
          notifyError(error);
        }
        this.store(readQueue().slice(1));
      }
    });
  }

  private store(queue: SessionReport[]): void {
    writeStored(KEY, queue.length ? queue : null);
    this.count.set(queue.length);
  }
}
