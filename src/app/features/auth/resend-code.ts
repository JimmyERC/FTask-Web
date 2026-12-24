import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { map, takeWhile, timer } from 'rxjs';
import { HlmButton } from '@ui/button';
import { attempt } from '@lib/feedback';

const WAIT_SECONDS = 60;

/** Asks for another code. The API accepts one per minute, so the button waits too. */
@Component({
  selector: 'ft-resend-code',
  imports: [HlmButton],
  template: `
    <button
      hlmBtn
      type="button"
      variant="ghost"
      class="w-full"
      [disabled]="blocked()"
      (click)="resend()"
    >
      {{ wait() > 0 ? 'Podrás pedir otro en ' + wait() + ' s' : 'Enviar otro código' }}
    </button>
  `,
})
export class ResendCode {
  readonly send = input.required<() => Promise<unknown>>();
  private readonly destroyRef = inject(DestroyRef);
  private readonly sending = signal(false);
  protected readonly wait = signal(0);
  protected readonly blocked = computed(() => this.sending() || this.wait() > 0);

  constructor() {
    this.startWaiting();
  }

  protected async resend(): Promise<void> {
    this.sending.set(true);
    const sent = await attempt(this.send(), 'Te enviamos otro código.');
    this.sending.set(false);
    if (sent) this.startWaiting();
  }

  private startWaiting(): void {
    timer(0, 1000)
      .pipe(
        map((second) => WAIT_SECONDS - second),
        takeWhile((left) => left >= 0),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((left) => this.wait.set(left));
  }
}
