import type { ComponentType } from '@angular/cdk/portal';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { HlmDialogService } from '@ui/dialog';
import { ConfirmDialog, type ConfirmOptions } from './confirm-dialog';

/** Opens dialogs and waits for their answer; `undefined` means the user closed it. */
@Service()
export class Dialogs {
  private readonly dialogs = inject(HlmDialogService);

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

  async confirm(options: ConfirmOptions): Promise<boolean> {
    return (await this.open<boolean>(ConfirmDialog, options, 'sm:max-w-md')) === true;
  }
}
