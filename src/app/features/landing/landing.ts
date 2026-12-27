import { Component, computed, DestroyRef, DOCUMENT, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePause, lucidePlay } from '@ng-icons/lucide';
import { filter, interval } from 'rxjs';
import { Logo } from '@components/logo';
import { ThemeToggle } from '@components/theme-toggle';
import { SessionStore } from '@features/auth/session-store';
import { LandingStory } from './landing-story';

interface Phase {
  id: 'focus' | 'rest' | 'advance';
  tab: string;
  word: string;
  line: string;
  clock: string;
  /** Part of the ring that is still full, from 0 to 1. */
  left: number;
}

const PHASES: readonly Phase[] = [
  {
    id: 'focus',
    tab: 'Enfoca',
    word: 'ENFOCA',
    line: 'Elige una tarea y dale 25 minutos. Lo demás puede esperar.',
    clock: '25:00',
    left: 1,
  },
  {
    id: 'rest',
    tab: 'Respira',
    word: 'RESPIRA',
    line: 'Suelta la pantalla 5 minutos. FTask te avisa cuando toque volver.',
    clock: '05:00',
    left: 0.2,
  },
  {
    id: 'advance',
    tab: 'Avanza',
    word: 'AVANZA',
    line: 'Cada Pomodoro queda en su proyecto, y ves cuánto falta de verdad.',
    clock: 'Hecho',
    left: 0,
  },
];

const PHASE_MS = 5200;

@Component({
  selector: 'ft-landing',
  imports: [RouterLink, NgIcon, Logo, LandingStory, ThemeToggle],
  providers: [provideIcons({ lucidePause, lucidePlay })],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
  host: {
    '[attr.data-phase]': 'phase().id',
    '(pointermove)': 'follow($event)',
  },
})
export class Landing {
  private readonly document = inject(DOCUMENT);
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  protected readonly signedIn = inject(SessionStore).isAuthenticated;
  protected readonly phases = PHASES;
  protected readonly index = signal(0);
  protected readonly phase = computed(() => PHASES[this.index()]);
  /** A list of one, so each word enters and leaves as its own element. */
  protected readonly current = computed(() => [this.phase()]);
  protected readonly playing = signal(!this.calm);
  protected readonly tilt = signal({ x: 0, y: 0 });

  protected readonly ticks = Array.from({ length: 60 }, (_, index) => index * 6);
  /** Stacked discs give the clock a real edge when it turns. */
  protected readonly edge = Array.from({ length: 9 }, (_, index) => index * -4);
  protected readonly ring = 2 * Math.PI * 132;

  constructor() {
    interval(PHASE_MS)
      .pipe(
        filter(() => this.playing() && !this.document.hidden && scrollY < innerHeight / 2),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.index.update((index) => (index + 1) % PHASES.length));
  }

  protected show(index: number): void {
    this.index.set(index);
    this.playing.set(false);
  }

  protected follow(event: PointerEvent): void {
    if (this.calm || event.pointerType !== 'mouse' || scrollY > innerHeight) return;
    this.tilt.set({
      x: (event.clientX / innerWidth - 0.5) * 14,
      y: (event.clientY / innerHeight - 0.5) * -10,
    });
  }
}
