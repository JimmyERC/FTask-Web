import { Component, computed, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMoon, lucideSun } from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';
import { ThemeStore } from '@lib/theme';

@Component({
  selector: 'ft-theme-toggle',
  imports: [HlmButton, NgIcon],
  providers: [provideIcons({ lucideMoon, lucideSun })],
  template: `
    <button
      hlmBtn
      type="button"
      variant="ghost"
      size="icon"
      class="rounded-full"
      [attr.aria-label]="isDark() ? 'Usar tema claro' : 'Usar tema oscuro'"
      (click)="store.toggle()"
    >
      @if (isDark()) {
        <ng-icon name="lucideSun" animate.enter="pop" />
      } @else {
        <ng-icon name="lucideMoon" animate.enter="pop" />
      }
    </button>
  `,
})
export class ThemeToggle {
  protected readonly store = inject(ThemeStore);
  protected readonly isDark = computed(() => this.store.theme() === 'dark');
}
