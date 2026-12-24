import { Component, computed, input } from '@angular/core';
import { plural } from '@lib/text';
import { ProgressBar } from './progress-bar';

/** `3 de 8 Pomodoros` with its bar. */
@Component({
  selector: 'ft-pomodoro-count',
  imports: [ProgressBar],
  host: { class: 'grid gap-1.5' },
  template: `
    <span class="text-muted-foreground tabular text-sm">{{ text() }}</span>
    <ft-progress-bar [value]="completed()" [max]="estimated()" />
  `,
})
export class PomodoroCount {
  readonly completed = input.required<number>();
  readonly estimated = input.required<number>();
  protected readonly text = computed(() =>
    this.estimated()
      ? `${this.completed()} de ${plural(this.estimated(), 'Pomodoro', 'Pomodoros')}`
      : 'Sin tareas todavía',
  );
}
