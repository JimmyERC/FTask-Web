import { Component, input } from '@angular/core';

/** Stands in for the logo until there is one: the letters FT and the name. */
@Component({
  selector: 'ft-brand',
  host: { class: 'inline-flex items-center gap-2' },
  template: `
    <span
      class="font-display grid size-8 shrink-0 place-items-center rounded-lg bg-(--gold) text-sm text-(--on-gold)"
      aria-hidden="true"
      >FT</span
    >
    <span [class]="compact() ? 'sr-only' : 'text-base font-semibold tracking-tight'">FTask</span>
  `,
})
export class Brand {
  readonly compact = input(false);
}
