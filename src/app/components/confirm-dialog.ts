import { Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleCheck, lucideTriangleAlert } from '@ng-icons/lucide';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import {
  HlmAlertDialogAction,
  HlmAlertDialogCancel,
  HlmAlertDialogContent,
  HlmAlertDialogDescription,
  HlmAlertDialogFooter,
  HlmAlertDialogHeader,
  HlmAlertDialogMedia,
  HlmAlertDialogTitle,
} from '@ui/alert-dialog';

export interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
}

@Component({
  selector: 'ft-confirm-dialog',
  imports: [
    NgIcon,
    HlmAlertDialogAction,
    HlmAlertDialogCancel,
    HlmAlertDialogContent,
    HlmAlertDialogDescription,
    HlmAlertDialogFooter,
    HlmAlertDialogHeader,
    HlmAlertDialogMedia,
    HlmAlertDialogTitle,
  ],
  providers: [provideIcons({ lucideCircleCheck, lucideTriangleAlert })],
  template: `
    <hlm-alert-dialog-content>
      <hlm-alert-dialog-header>
        <hlm-alert-dialog-media
          [class]="options.destructive ? 'bg-destructive/10 text-destructive' : 'text-primary-ink'"
        >
          <ng-icon [name]="options.destructive ? 'lucideTriangleAlert' : 'lucideCircleCheck'" />
        </hlm-alert-dialog-media>
        <h2 hlmAlertDialogTitle>{{ options.title }}</h2>
        <p hlmAlertDialogDescription>{{ options.description }}</p>
      </hlm-alert-dialog-header>
      <hlm-alert-dialog-footer>
        <button hlmAlertDialogCancel>Cancelar</button>
        <button
          hlmAlertDialogAction
          [variant]="options.destructive ? 'destructive' : 'default'"
          (click)="ref.close(true)"
        >
          {{ options.confirmLabel }}
        </button>
      </hlm-alert-dialog-footer>
    </hlm-alert-dialog-content>
  `,
})
export class ConfirmDialog {
  protected readonly ref = inject<BrnDialogRef<boolean>>(BrnDialogRef);
  protected readonly options = injectBrnDialogContext<ConfirmOptions>();
}
