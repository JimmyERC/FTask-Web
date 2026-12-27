import { Component, input } from '@angular/core';
import { Logo } from './logo';

/** The logo and the name. */
@Component({
  selector: 'ft-brand',
  imports: [Logo],
  host: { class: 'inline-flex items-center gap-2' },
  template: `
    <ft-logo class="size-11" />
    <span [class]="compact() ? 'sr-only' : 'text-base font-semibold tracking-tight'">FTask</span>
  `,
})
export class Brand {
  readonly compact = input(false);
}
