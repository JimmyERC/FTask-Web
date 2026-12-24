import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HlmToaster } from '@ui/sonner';
import { WakeNotice } from '@components/wake-notice';
import { ThemeStore } from '@lib/theme';

@Component({
  selector: 'ft-root',
  imports: [RouterOutlet, HlmToaster, WakeNotice],
  template: `
    <router-outlet />
    <ft-wake-notice />
    @defer (on idle) {
      <hlm-toaster [theme]="theme()" position="bottom-right" />
    }
  `,
})
export class App {
  protected readonly theme = inject(ThemeStore).theme;
}
