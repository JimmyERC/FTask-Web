import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { estimate } from '@lib/estimate';
import { formatMinutes } from '@lib/dates';
import { plural } from '@lib/text';

const DEFAULTS = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
};

/** The part below the hero. It loads when the visitor gets there. */
@Component({
  selector: 'ft-landing-story',
  imports: [RouterLink, NgIcon],
  providers: [provideIcons({ lucideCheck })],
  templateUrl: './landing-story.html',
  styleUrl: './landing-story.css',
})
export class LandingStory {
  readonly signedIn = input(false);

  protected readonly plural = plural;
  protected readonly tasks = [
    { name: 'Diseñar la base de datos', done: 4, estimated: 4 },
    { name: 'Escribir los casos de uso', done: 3, estimated: 5 },
    { name: 'Documentar los endpoints', done: 0, estimated: 2 },
  ];
  protected readonly week = [
    { title: 'Estudiar las presentaciones de POO', group: 'Esencial', done: true },
    { title: 'Pagar el recibo de la luz', group: 'Esencial', done: false },
    { title: 'Ordenar las fotos del viaje', group: 'No esencial', done: false },
  ];
  protected readonly goals = [
    { title: 'Leer Hábitos Atómicos', done: true },
    { title: 'Darle un regalo a mi mamá', done: true },
    { title: 'Terminar el curso de Angular', done: false },
  ];

  protected readonly pomodoros = signal(5);
  protected readonly plan = computed(() => estimate(this.pomodoros(), DEFAULTS));
  protected readonly total = computed(() => formatMinutes(this.plan().totalMinutes));
  protected readonly finish = computed(() =>
    new Date(Date.now() + this.plan().totalMinutes * 60_000).toLocaleTimeString('es', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  );
  protected readonly blocks = computed(() =>
    Array.from({ length: this.pomodoros() }, (_, index) => ({
      index,
      rest:
        index === this.pomodoros() - 1
          ? null
          : (index + 1) % DEFAULTS.longBreakInterval === 0
            ? DEFAULTS.longBreakMinutes
            : DEFAULTS.shortBreakMinutes,
    })),
  );

  protected dots(count: number): number[] {
    return Array.from({ length: count }, (_, index) => index);
  }
}
