import { Component, input } from '@angular/core';

/** One number with its name, as in the metrics of PragmaCRM. */
@Component({
  selector: 'ft-metric-stat',
  host: { class: 'bg-card shadow-card block rounded-xl p-5' },
  template: `
    <p class="text-muted-foreground text-sm">{{ label() }}</p>
    <p class="mt-1 text-3xl font-semibold tracking-tight">{{ value() }}</p>
    @if (note()) {
      <p class="text-muted-foreground mt-1 text-sm">{{ note() }}</p>
    }
  `,
})
export class MetricStat {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly note = input('');
}
