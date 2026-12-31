import type { ComponentType } from '@angular/cdk/portal';
import { inject, Service } from '@angular/core';
import { BrnDialogService, cssClassesToArray } from '@spartan-ng/brain/dialog';
import { firstValueFrom } from 'rxjs';
import { hlmDialogOverlayClass, HlmDialogService } from '@ui/dialog';
import { ConfirmDialog, type ConfirmOptions } from './confirm-dialog';

const OVERLAY = cssClassesToArray(hlmDialogOverlayClass);

/** Opens dialogs and waits for their answer; `undefined` means the user closed it. */
@Service()
export class Dialogs {
  private readonly dialogs = inject(HlmDialogService);
  private readonly alerts = inject(BrnDialogService);

  open<TResult, TContext extends object = object>(
    component: ComponentType<unknown>,
    context?: TContext,
    contentClass = 'sm:max-w-lg',
  ): Promise<TResult | undefined> {
    const ref = this.dialogs.open<TResult>(component, {
      context,
      contentClass: `max-h-[calc(100dvh-2rem)] overflow-y-auto ${contentClass}`,
      closeLabel: 'Cerrar',
    });
    return firstValueFrom(ref.closed$, { defaultValue: undefined });
  }

  /** Asks before something that cannot be undone, so a click outside does not close it. */
  async confirm(options: ConfirmOptions): Promise<boolean> {
    const ref = this.alerts.open<ConfirmOptions, boolean>(
      ConfirmDialog,
      undefined,
      { ...options },
      { role: 'alertdialog', closeOnOutsidePointerEvents: false, backdropClass: OVERLAY },
    );
    return (await firstValueFrom(ref.closed$, { defaultValue: undefined })) === true;
  }
}
