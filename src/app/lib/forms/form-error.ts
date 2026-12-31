import { Component, computed, input } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTriangleAlert } from '@ng-icons/lucide';
import { HlmAlert, HlmAlertDescription } from '@ui/alert';

/** Error of the whole form, usually the answer of the API. */
@Component({
  selector: 'ft-form-error',
  imports: [NgIcon, HlmAlert, HlmAlertDescription],
  providers: [provideIcons({ lucideTriangleAlert })],
  host: { 'aria-live': 'polite', class: 'empty:hidden' },
  template: `
    @if (message(); as message) {
      <hlm-alert variant="destructive" animate.enter="row-enter">
        <ng-icon name="lucideTriangleAlert" />
        <p hlmAlertDescription>{{ message }}</p>
      </hlm-alert>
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
