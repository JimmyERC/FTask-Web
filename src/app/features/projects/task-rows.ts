import { Component, computed, input } from '@angular/core';
import {
  applyEach,
  type FieldTree,
  FormField,
  max,
  maxLength,
  min,
  required,
  schema,
} from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideX } from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';
import { HlmInput } from '@ui/input';
import { plural } from '@lib/text';
import type { TaskInput } from './projects.types';

export const newTaskRow = (): TaskInput => ({ name: '', description: '', estimatedPomodoros: 1 });

export const taskRowsSchema = schema<TaskInput[]>((tasks) => {
  applyEach(tasks, (task) => {
    required(task.name, { message: 'Ponle un nombre a cada tarea.' });
    maxLength(task.name, 200, { message: 'Usa 200 caracteres o menos por tarea.' });
    required(task.estimatedPomodoros, { message: 'Estima cada tarea.' });
    min(task.estimatedPomodoros, 1, { message: 'Estima entre 1 y 100 Pomodoros.' });
    max(task.estimatedPomodoros, 100, { message: 'Estima entre 1 y 100 Pomodoros.' });
  });
});

/** Several tasks in one form, each with its name and its Pomodoros. */
@Component({
  selector: 'ft-task-rows',
  imports: [FormField, NgIcon, HlmButton, HlmInput],
  providers: [provideIcons({ lucidePlus, lucideX })],
  host: { class: 'block' },
  template: `
    <fieldset class="grid gap-2">
      <legend class="mb-2 text-sm font-medium">
        {{ legend() }}
        <span class="text-muted-foreground font-normal">({{ total() }} en total)</span>
      </legend>
      @for (task of rows(); track task; let i = $index) {
        <div class="flex items-start gap-2" animate.enter="row-enter">
          <input
            hlmInput
            type="text"
            autocomplete="off"
            class="flex-1"
            [attr.aria-label]="'Nombre de la tarea ' + (i + 1)"
            [formField]="task.name"
          />
          <input
            hlmInput
            type="number"
            inputmode="numeric"
            class="w-18"
            [attr.aria-label]="'Pomodoros de la tarea ' + (i + 1)"
            [formField]="task.estimatedPomodoros"
          />
          <button
            hlmBtn
            type="button"
            variant="ghost"
            size="icon"
            [attr.aria-label]="'Quitar la tarea ' + (i + 1)"
            [disabled]="rows().length === 1"
            (click)="remove(i)"
          >
            <ng-icon name="lucideX" />
          </button>
        </div>
      }
      <p class="text-destructive text-sm empty:hidden" aria-live="polite">{{ message() }}</p>
      <button hlmBtn type="button" variant="ghost" class="w-fit" (click)="add()">
        <ng-icon name="lucidePlus" /> Otra tarea
      </button>
    </fieldset>
  `,
})
export class TaskRows {
  readonly rows = input.required<FieldTree<TaskInput[]>>();
  readonly legend = input.required<string>();

  protected readonly total = computed(() =>
    plural(
      this.rows()()
        .value()
        .reduce((sum, task) => sum + (task.estimatedPomodoros || 0), 0),
      'Pomodoro',
      'Pomodoros',
    ),
  );
  protected readonly message = computed(() => {
    for (const task of this.rows()) {
      const failed = [task.name(), task.estimatedPomodoros()].find(
        (field) => field.touched() && field.invalid(),
      );
      if (failed) return failed.errors()[0]?.message;
    }
    return undefined;
  });

  protected add(): void {
    this.rows()().value.update((tasks) => [...tasks, newTaskRow()]);
  }

  protected remove(index: number): void {
    this.rows()().value.update((tasks) => tasks.toSpliced(index, 1));
  }
}
