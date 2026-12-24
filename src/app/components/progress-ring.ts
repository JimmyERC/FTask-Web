import { Component, computed, input } from '@angular/core';
import { percent } from '@lib/text';

const LENGTH = 2 * Math.PI * 42;

/** A percentage as a ring, with the number in the middle. */
@Component({
  selector: 'ft-progress-ring',
  host: {
    class: 'relative grid aspect-square place-items-center',
    role: 'img',
    '[attr.aria-label]': 'label()',
  },
  template: `
    <svg viewBox="0 0 100 100" class="absolute inset-0 -rotate-90" aria-hidden="true">
      <circle cx="50" cy="50" r="42" fill="none" stroke="var(--track)" stroke-width="9" />
      @if (value()) {
        <circle
          class="transition-[stroke-dashoffset] duration-700 ease-(--ease-out-quint)"
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="var(--chart-1)"
          stroke-width="9"
          stroke-linecap="round"
          [attr.stroke-dasharray]="length"
          [style.stroke-dashoffset]="length * (1 - ratio())"
        />
      }
    </svg>
    <span class="font-display text-[1.3em] leading-none" aria-hidden="true">{{ share() }}%</span>
  `,
})
export class ProgressRing {
  readonly value = input.required<number>();
  readonly max = input.required<number>();
  protected readonly length = LENGTH;
  protected readonly share = computed(() => percent(this.value(), this.max()));
  protected readonly ratio = computed(() =>
    this.max() ? Math.min(1, this.value() / this.max()) : 0,
  );
  protected readonly label = computed(() => `${this.share()} %: ${this.value()} de ${this.max()}`);
}
