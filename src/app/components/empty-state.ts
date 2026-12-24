import { Component, input } from '@angular/core';

/** An empty list explains what goes there and offers the first step. */
@Component({
  selector: 'ft-empty-state',
  host: {
    class:
      'border-border flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-10 text-center',
  },
  template: `
    <p class="font-medium">{{ heading() }}</p>
    <p class="text-muted-foreground max-w-[48ch] text-sm">{{ description() }}</p>
    <div class="mt-2 empty:hidden"><ng-content /></div>
  `,
})
export class EmptyState {
  readonly heading = input.required<string>();
  readonly description = input('');
}
