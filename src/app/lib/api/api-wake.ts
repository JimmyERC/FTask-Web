import { Service, signal } from '@angular/core';

/** After this long without an answer, a restart or a sleeping host may have stopped the API. */
const ASLEEP_AFTER_MS = 10 * 60_000;
const NOTICE_AFTER_MS = 3_000;
const RETRY_EVERY_MS = 3_000;
const GIVE_UP_AFTER_MS = 180_000;
/** What the hosting answers while the API starts. */
const STARTING = new Set([502, 503, 504]);

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits for the API to be awake before the real request leaves.
 *
 * It asks with a GET that changes nothing, so a login or a token renewal is sent only
 * once: repeating those could duplicate data or close every session.
 */
@Service()
export class ApiWake {
  private readonly slow = signal(false);
  private lastAnswer = -Infinity;
  private pending?: Promise<void>;

  /** True while the wait is long enough to need an explanation. */
  readonly waking = this.slow.asReadonly();

  answered(): void {
    this.lastAnswer = Date.now();
  }

  ready(): Promise<void> {
    if (Date.now() - this.lastAnswer < ASLEEP_AFTER_MS) return Promise.resolve();
    return (this.pending ??= this.wake().finally(() => (this.pending = undefined)));
  }

  private async wake(): Promise<void> {
    const notice = setTimeout(() => this.slow.set(true), NOTICE_AFTER_MS);
    const deadline = Date.now() + GIVE_UP_AFTER_MS;
    try {
      while (Date.now() < deadline) {
        const { status } = await fetch('/api/v1/users/me', {
          cache: 'no-store',
          signal: AbortSignal.timeout(deadline - Date.now()),
        });
        // Without a token it answers 401, which is enough to know that it is up.
        if (!STARTING.has(status)) return this.answered();
        await wait(RETRY_EVERY_MS);
      }
    } catch {
      // No connection or no time left: the real request goes out and explains the failure.
    } finally {
      clearTimeout(notice);
      this.slow.set(false);
    }
  }
}
