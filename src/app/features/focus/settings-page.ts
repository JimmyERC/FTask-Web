import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import {
  form,
  FormField,
  FormRoot,
  max,
  min,
  required,
  type SchemaPath,
} from '@angular/forms/signals';
import { HlmButton } from '@ui/button';
import { HlmInput } from '@ui/input';
import { HlmSkeleton } from '@ui/skeleton';
import { HlmSwitch } from '@ui/switch';
import { LoadError } from '@components/load-error';
import { PageHeader } from '@components/page-header';
import { formatMinutes } from '@lib/dates';
import { notifySuccess } from '@lib/feedback';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
import { DEFAULT_SETTINGS, type PomodoroSettings } from './focus.types';
import { SettingsStore } from './settings-store';

function minutesRules(path: SchemaPath<number>): void {
  required(path, { message: 'Escribe los minutos.' });
  min(path, 1, { message: 'El mínimo es 1 minuto.' });
  max(path, 300, { message: 'El máximo son 300 minutos (5 horas).' });
}

/** The fields of the form, always in the same order so they can be compared. */
const editable = (settings: PomodoroSettings) => ({
  focusMinutes: settings.focusMinutes,
  shortBreakMinutes: settings.shortBreakMinutes,
  longBreakMinutes: settings.longBreakMinutes,
  longBreakInterval: settings.longBreakInterval,
  autoCompleteTasks: settings.autoCompleteTasks,
  autoStartBreaks: settings.autoStartBreaks,
  autoStartFocus: settings.autoStartFocus,
});

@Component({
  selector: 'ft-settings-page',
  imports: [
    FormField,
    FormRoot,
    HlmButton,
    HlmInput,
    HlmSkeleton,
    HlmSwitch,
    FormError,
    FormFieldLayout,
    LoadError,
    PageHeader,
  ],
  host: {
    // What is left of the window under the top bar, so everything is in sight at once.
    class: '-mb-7 flex flex-col lg:min-h-[calc(100dvh-(--spacing(21)))]',
  },
  template: `
    <ft-page-header
      heading="Ajustes de Pomodoro"
      description="Se aplican a la próxima sesión que empieces."
    />
    @if (store.resource.error(); as error) {
      <ft-load-error class="mt-6" [error]="error" (retry)="store.resource.reload()" />
    } @else if (!store.resource.hasValue()) {
      <hlm-skeleton class="mt-6 min-h-96 flex-1 rounded-xl" />
    } @else {
      <form [formRoot]="form" class="mt-6 flex flex-1 flex-col gap-4 short:mt-2 short:gap-3">
        <div class="grid flex-1 gap-4 lg:grid-cols-2 short:gap-3">
          <section class="bg-card shadow-card flex flex-col rounded-xl p-6 short:px-5 short:py-3">
            <h2 class="text-lg font-semibold">Duración</h2>
            <div
              class="mt-4 grid flex-1 content-evenly gap-5 sm:grid-cols-2 short:mt-2 short:gap-3"
            >
              @for (length of lengths; track length.key) {
                <ft-field [label]="length.label" [of]="form[length.key]">
                  <input
                    hlmInput
                    type="number"
                    inputmode="numeric"
                    class="font-display h-auto py-2 text-4xl leading-tight tabular-nums md:text-4xl short:py-1 short:text-2xl"
                    [formField]="form[length.key]"
                  />
                </ft-field>
              }
            </div>
          </section>
          <section class="bg-card shadow-card flex flex-col rounded-xl p-6 short:px-5 short:py-3">
            <h2 class="text-lg font-semibold">Automático</h2>
            <div class="mt-2 flex flex-1 flex-col">
              @for (option of options; track option.key) {
                <label
                  class="border-border flex flex-1 items-center gap-4 border-b py-4 last:border-0 short:py-1"
                >
                  <span class="flex-1">
                    <span class="block font-medium">{{ option.label }}</span>
                    <span class="text-muted-foreground block text-sm">{{ option.hint }}</span>
                  </span>
                  <hlm-switch
                    [checked]="form[option.key]().value()"
                    [aria-label]="option.label"
                    (checkedChange)="form[option.key]().value.set($event)"
                  />
                </label>
              }
            </div>
          </section>
        </div>

        <section
          class="bg-card shadow-card flex flex-wrap items-center gap-x-8 gap-y-4 rounded-xl p-6 short:px-5 short:py-2"
          aria-labelledby="cycle-title"
        >
          <div class="min-w-0 flex-1 basis-80">
            <h2 id="cycle-title" class="font-semibold">
              Un ciclo completo dura {{ cycle().total }}
            </h2>
            <div class="mt-3 flex h-5 gap-0.5" aria-hidden="true">
              @for (part of cycle().parts; track $index) {
                <span
                  class="min-w-0.5 rounded-[4px] transition-[flex-grow] duration-300"
                  [style.flex]="part.minutes + ' 1 0'"
                  [style.background]="part.color"
                ></span>
              }
            </div>
            <p class="text-muted-foreground mt-2 flex flex-wrap gap-x-4 text-sm">
              @for (item of legend; track item.label) {
                <span class="inline-flex items-center gap-2">
                  <span
                    class="size-2.5 rounded-[3px]"
                    [style.background]="item.color"
                    aria-hidden="true"
                  ></span>
                  {{ item.label }}
                </span>
              }
            </p>
          </div>
          <ft-form-error [of]="form" />
          <button
            hlmBtn
            type="submit"
            size="lg"
            class="max-sm:w-full"
            [disabled]="form().submitting() || !changed()"
          >
            {{ form().submitting() ? 'Guardando…' : 'Guardar cambios' }}
          </button>
        </section>
      </form>
    }
  `,
})
export class SettingsPage {
  protected readonly store = inject(SettingsStore);

  protected readonly lengths = [
    { key: 'focusMinutes', label: 'Enfoque (minutos)' },
    { key: 'shortBreakMinutes', label: 'Descanso corto (minutos)' },
    { key: 'longBreakMinutes', label: 'Descanso largo (minutos)' },
    { key: 'longBreakInterval', label: 'Pomodoros por ciclo' },
  ] as const;

  protected readonly legend = [
    { label: 'Enfoque', color: 'var(--chart-1)' },
    { label: 'Descanso corto', color: 'var(--chart-2)' },
    { label: 'Descanso largo', color: 'var(--chart-3)' },
  ];

  protected readonly options = [
    {
      key: 'autoStartBreaks',
      label: 'Empezar los descansos solos',
      hint: 'Al terminar un Pomodoro, el descanso arranca sin pulsar nada.',
    },
    {
      key: 'autoStartFocus',
      label: 'Empezar el enfoque solo',
      hint: 'Al terminar un descanso, arranca el siguiente Pomodoro.',
    },
    {
      key: 'autoCompleteTasks',
      label: 'Completar tareas al llegar a su estimación',
      hint: 'La tarea se marca al sumar los Pomodoros que estimaste.',
    },
  ] as const;

  private readonly model = signal(editable(DEFAULT_SETTINGS));
  protected readonly changed = computed(
    () => JSON.stringify(this.model()) !== JSON.stringify(editable(this.store.settings())),
  );
  /** What the numbers on screen add up to, before saving them. */
  protected readonly cycle = computed(() => {
    const { focusMinutes, shortBreakMinutes, longBreakMinutes, longBreakInterval } = this.model();
    // While typing, a field may be empty or out of range.
    const rounds = Math.min(10, Math.max(1, Math.trunc(longBreakInterval) || 1));
    const minutes = (value: number) => Math.max(0, value || 0);
    const [focus, short, long] = this.legend.map(({ color }) => color);
    const parts = Array.from({ length: rounds }, (_, index) => [
      { minutes: minutes(focusMinutes), color: focus },
      index === rounds - 1
        ? { minutes: minutes(longBreakMinutes), color: long }
        : { minutes: minutes(shortBreakMinutes), color: short },
    ]).flat();
    return { parts, total: formatMinutes(parts.reduce((sum, part) => sum + part.minutes, 0)) };
  });
  protected readonly form = form(
    this.model,
    (path) => {
      minutesRules(path.focusMinutes);
      minutesRules(path.shortBreakMinutes);
      minutesRules(path.longBreakMinutes);
      required(path.longBreakInterval, { message: 'Escribe un número del 1 al 10.' });
      min(path.longBreakInterval, 1, { message: 'El mínimo es 1.' });
      max(path.longBreakInterval, 10, { message: 'El máximo es 10.' });
    },
    {
      submission: {
        action: onSubmit(async () => {
          await this.store.update(this.model());
          notifySuccess('Ajustes guardados.');
        }),
      },
    },
  );

  constructor() {
    // The form starts with what the API has, also when it arrives after the page.
    effect(() => {
      const settings = editable(this.store.settings());
      untracked(() => this.form().reset(settings));
    });
  }
}
