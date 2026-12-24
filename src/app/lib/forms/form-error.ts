import { Component, computed, input } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';

/** Error of the whole form, usually the answer of the API. */
@Component({
  selector: 'ft-form-error',
  host: { 'aria-live': 'polite', class: 'empty:hidden' },
  template: `
    @if (message(); as message) {
      <p
        class="bg-destructive/10 text-destructive rounded-md px-3 py-2 text-sm"
        animate.enter="row-enter"
      >
        {{ message }}
      </p>
    }
  `,
})
export class FormError {
  readonly of = input.required<FieldTree<unknown>>();
  protected readonly message = computed(
    () =>
      this.of()()
        .errors()
        .find((error) => error.kind === 'server')?.message,
  );
}
