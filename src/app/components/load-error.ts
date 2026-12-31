import { Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTriangleAlert } from '@ng-icons/lucide';
import { HlmAlert, HlmAlertDescription, HlmAlertTitle } from '@ui/alert';
import { HlmButton } from '@ui/button';
import { toApiError } from '@lib/api/api-error';

/** What a page shows when its data did not load. */
@Component({
  selector: 'ft-load-error',
  imports: [NgIcon, HlmAlert, HlmAlertTitle, HlmAlertDescription, HlmButton],
  providers: [provideIcons({ lucideTriangleAlert })],
  host: { class: 'block' },
  template: `
    <hlm-alert variant="destructive">
      <ng-icon name="lucideTriangleAlert" />
      <p hlmAlertTitle>No se pudo cargar</p>
      <p hlmAlertDescription>{{ message() }}</p>
      <button
        hlmBtn
        type="button"
        variant="outline"
        size="sm"
        class="text-foreground col-start-2 mt-2 w-fit"
        (click)="retry.emit()"
      >
        Reintentar
      </button>
    </hlm-alert>
  `,
})
export class LoadError {
  readonly error = input.required<unknown>();
  readonly retry = output();
  protected readonly message = computed(() => toApiError(this.error()).message);
}
