import { DOCUMENT, effect, inject, Service, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

/** Light or dark. `public/theme-init.js` applies the first one before Angular loads. */
@Service()
export class ThemeStore {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly current = signal<Theme>(this.root.classList.contains('dark') ? 'dark' : 'light');

  readonly theme = this.current.asReadonly();

  constructor() {
    effect(() => this.root.classList.toggle('dark', this.current() === 'dark'));
  }

  toggle(): void {
    this.current.update((theme) => (theme === 'dark' ? 'light' : 'dark'));
    try {
      localStorage.setItem('ftask.theme', this.current());
    } catch {
      // The choice just lasts until the page closes.
    }
  }
}
