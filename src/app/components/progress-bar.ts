import { Component, computed, input } from '@angular/core';
import { percent } from '@lib/text';

/** Thin meter. What it means is always written next to it, so it stays out of the a11y tree. */
@Component({
  selector: 'ft-progress-bar',
  host: { class: 'bg-track block h-1.5 overflow-hidden rounded-full', 'aria-hidden': 'true' },
  template: `
    <span
      class="block h-full origin-left rounded-full transition-transform duration-700 ease-(--ease-out-quint)"
      [class]="ratio() >= 1 ? 'bg-chart-3' : 'bg-chart-1'"
      [style.transform]="'scaleX(' + ratio() + ')'"
    ></span>
  `,
})
export class ProgressBar {
  readonly value = input.required<number>();
  readonly max = input.required<number>();
  protected readonly ratio = computed(() => Math.min(1, percent(this.value(), this.max()) / 100));
}
