import { Component, computed, input } from '@angular/core';
import { STATUS_LABEL, TASK_STATUS_LABEL, type WorkStatus } from './projects.types';

@Component({
  selector: 'ft-status-badge',
  host: {
    class: 'inline-flex shrink-0 items-center gap-1.5 text-sm whitespace-nowrap',
  },
  template: `
    <span class="size-2 rounded-full" [class]="dot()" aria-hidden="true"></span>{{ label() }}
  `,
})
export class StatusBadge {
  readonly status = input.required<WorkStatus>();
  readonly of = input<'project' | 'task'>('project');
  protected readonly label = computed(
    () => (this.of() === 'task' ? TASK_STATUS_LABEL : STATUS_LABEL)[this.status()],
  );
  protected readonly dot = computed(
    () =>
      ({ PENDING: 'bg-chart-2', IN_PROGRESS: 'bg-chart-1', COMPLETED: 'bg-chart-3' })[
        this.status()
      ],
  );
}
