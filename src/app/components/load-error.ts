import { Component, computed, input, output } from '@angular/core';
import { HlmButton } from '@ui/button';
import { toApiError } from '@lib/api/api-error';

/** What a page shows when its data did not load. */
@Component({
  selector: 'ft-load-error',
  imports: [HlmButton],
  host: {
    role: 'alert',
    class: 'bg-card shadow-card flex flex-col items-start gap-3 rounded-xl p-6',
  },
  template: `
    <p class="font-medium">No se pudo cargar</p>
    <p class="text-muted-foreground text-sm">{{ message() }}</p>
    <button hlmBtn type="button" variant="outline" (click)="retry.emit()">Reintentar</button>
  `,
})
export class LoadError {
  readonly error = input.required<unknown>();
  readonly retry = output();
  protected readonly message = computed(() => toApiError(this.error()).message);
}
