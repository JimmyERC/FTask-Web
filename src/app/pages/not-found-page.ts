import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@ui/button';

@Component({
  selector: 'ft-not-found-page',
  imports: [RouterLink, HlmButton],
  template: `
    <main class="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p class="font-display text-primary-ink text-[clamp(5rem,20vw,12rem)] leading-none">404</p>
        <h1 class="mt-4 text-xl font-semibold">Esta página no existe</h1>
        <p class="text-muted-foreground mt-1 text-sm">Puede que el enlace esté mal escrito.</p>
        <a hlmBtn routerLink="/" class="mt-6">Volver al inicio</a>
      </div>
    </main>
  `,
})
export class NotFoundPage {}
