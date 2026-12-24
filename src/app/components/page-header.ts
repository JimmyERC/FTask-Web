import { Component, input } from '@angular/core';

/** Title of a page, a line of context and its actions on the right. */
@Component({
  selector: 'ft-page-header',
  host: { class: 'flex flex-wrap items-end justify-between gap-x-6 gap-y-3' },
  template: `
    <div class="min-w-0 flex-1 basis-64">
      <h1 class="font-display text-2xl leading-tight break-words sm:text-3xl">{{ heading() }}</h1>
      @if (description()) {
        <p class="text-muted-foreground mt-1 max-w-[65ch] text-sm">{{ description() }}</p>
      }
    </div>
    <div class="flex flex-wrap items-center gap-2"><ng-content /></div>
  `,
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly description = input('');
}
