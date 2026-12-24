import { Component, inject } from '@angular/core';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButton } from '@ui/button';
import { HlmDialogDescription, HlmDialogFooter, HlmDialogHeader, HlmDialogTitle } from '@ui/dialog';

export interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
}

@Component({
  selector: 'ft-confirm-dialog',
  imports: [HlmButton, HlmDialogHeader, HlmDialogTitle, HlmDialogDescription, HlmDialogFooter],
  template: `
    <hlm-dialog-header>
      <h2 hlmDialogTitle>{{ options.title }}</h2>
      <p hlmDialogDescription>{{ options.description }}</p>
    </hlm-dialog-header>
    <hlm-dialog-footer class="mt-6">
      <button hlmBtn type="button" variant="outline" (click)="ref.close(false)">Cancelar</button>
      <button
        hlmBtn
        type="button"
        [variant]="options.destructive ? 'destructive' : 'default'"
        (click)="ref.close(true)"
      >
        {{ options.confirmLabel }}
      </button>
    </hlm-dialog-footer>
  `,
})
export class ConfirmDialog {
  protected readonly ref = inject<BrnDialogRef<boolean>>(BrnDialogRef);
  protected readonly options = injectBrnDialogContext<ConfirmOptions>();
}
