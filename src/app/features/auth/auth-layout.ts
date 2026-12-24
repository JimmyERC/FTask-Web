import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { Brand } from '@components/brand';
import { ThemeToggle } from '@components/theme-toggle';

const WORDS: Readonly<Record<string, string>> = {
  '/acceso': 'Enfoca',
  '/acceso/codigo': 'Entra',
  '/registro': 'Empieza',
  '/verificar-correo': 'Confirma',
};

/** The whole window in two halves: the form and the brand panel, whose word changes with the page. */
@Component({
  selector: 'ft-auth-layout',
  imports: [RouterLink, RouterOutlet, Brand, ThemeToggle],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.css',
})
export class AuthLayout {
  private readonly router = inject(Router);
  private readonly path = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.router.url.split('?')[0]),
    ),
    { requireSync: true },
  );
  protected readonly words = computed(() => [WORDS[this.path()] ?? 'Enfoca']);
  protected readonly ticks = Array.from({ length: 60 }, (_, index) => index * 6);
}
