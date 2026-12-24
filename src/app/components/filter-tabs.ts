import { Component, input, model } from '@angular/core';

export interface FilterTab<T> {
  value: T;
  label: string;
  count?: number;
}

/** A small set of exclusive filters, with their counts when they have them. */
@Component({
  selector: 'ft-filter-tabs',
  host: { class: 'block max-w-full overflow-x-auto' },
  template: `
    <div
      role="group"
      [attr.aria-label]="label()"
      class="bg-card shadow-card flex w-fit gap-1 rounded-full p-1"
    >
      @for (tab of tabs(); track tab.value) {
        <button
          type="button"
          class="focus-visible:outline-ring min-h-9 rounded-full px-4 text-sm whitespace-nowrap transition-[background-color,box-shadow] focus-visible:outline-2 focus-visible:-outline-offset-2"
          [class]="
            tab.value === value()
              ? 'bg-primary text-primary-foreground font-medium'
              : 'text-muted-foreground hover:text-foreground'
          "
          [attr.aria-pressed]="tab.value === value()"
          (click)="value.set(tab.value)"
        >
          {{ tab.label }}
          @if (tab.count !== undefined) {
            <span class="tabular ml-1">{{ tab.count }}</span>
          }
        </button>
      }
    </div>
  `,
})
export class FilterTabs<T extends string | number> {
  readonly label = input.required<string>();
  readonly tabs = input.required<readonly FilterTab<T>[]>();
  readonly value = model.required<T>();
}
