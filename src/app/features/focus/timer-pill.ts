import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FocusTimer } from './focus-timer';
import { PHASE_LABEL } from './focus.types';

/** The running timer, visible from any page. */
@Component({
  selector: 'ft-timer-pill',
  imports: [RouterLink],
  template: `
    @if (timer.status() !== 'idle') {
      <a
        routerLink="/enfoque"
        class="bg-card shadow-card hover:bg-accent flex h-9 items-center gap-2 rounded-full px-3 text-sm transition-colors"
        animate.enter="row-enter"
      >
        <span
          class="size-2 rounded-full"
          [class]="timer.phase() === 'focus' ? 'bg-chart-1' : 'bg-chart-2'"
          [class.motion-safe:animate-pulse]="timer.status() === 'running'"
        ></span>
        <span class="max-sm:sr-only">{{ label() }}</span>
        <span class="tabular font-semibold">{{ timer.clock() }}</span>
      </a>
    }
  `,
})
export class TimerPill {
  protected readonly timer = inject(FocusTimer);
  protected readonly label = computed(() =>
    this.timer.status() === 'paused' ? 'En pausa' : PHASE_LABEL[this.timer.phase()],
  );
}
