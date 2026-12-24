import { Component, computed, inject, signal } from '@angular/core';
import {
  applyEach,
  applyWhen,
  form,
  FormField,
  FormRoot,
  max,
  maxLength,
  min,
  required,
} from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideX } from '@ng-icons/lucide';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButton } from '@ui/button';
import { HlmDialogDescription, HlmDialogFooter, HlmDialogHeader, HlmDialogTitle } from '@ui/dialog';
import { HlmInput } from '@ui/input';
import { FilterTabs } from '@components/filter-tabs';
import { NativeSelect } from '@components/native-select';
import { projectsResource } from '@features/projects/projects-api';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
import { plural } from '@lib/text';
import { ConversionApi } from './conversion-api';
import type { PlanItem, PlanKind } from './plans.types';

export interface ConvertDialogContext {
  kind: PlanKind;
  item: PlanItem;
}

type Target = 'task' | 'project';

@Component({
  selector: 'ft-convert-dialog',
  imports: [
    FormField,
    FormRoot,
    NgIcon,
    HlmButton,
    HlmDialogHeader,
    HlmDialogTitle,
    HlmDialogDescription,
    HlmDialogFooter,
    HlmInput,
    FilterTabs,
    NativeSelect,
    FormError,
    FormFieldLayout,
  ],
  providers: [provideIcons({ lucidePlus, lucideX })],
  template: `
    <hlm-dialog-header>
      <h2 hlmDialogTitle>Convertir «{{ context.item.title }}»</h2>
      <p hlmDialogDescription>
        Sigue en tu lista y se marca cuando completes la tarea o el proyecto.
      </p>
    </hlm-dialog-header>

    <ft-filter-tabs class="mt-5" label="Convertir en" [tabs]="targets" [(value)]="target" />

    <form [formRoot]="form" class="mt-5 grid gap-5">
      @if (target() === 'task') {
        <ft-field label="Proyecto" [of]="form.projectId" [hint]="projectHint()">
          <select ftSelect [formField]="form.projectId">
            <option value="">Elige un proyecto</option>
            @for (project of projects.hasValue() ? projects.value() : []; track project.id) {
              <option [value]="project.id">
                {{ project.name }}{{ project.status === 'COMPLETED' ? ' (se reabrirá)' : '' }}
              </option>
            }
          </select>
        </ft-field>
        <ft-field label="Pomodoros estimados" [of]="form.estimatedPomodoros">
          <input
            hlmInput
            type="number"
            inputmode="numeric"
            class="max-w-28"
            [formField]="form.estimatedPomodoros"
          />
        </ft-field>
      } @else {
        <ft-field label="Nombre del proyecto" [of]="form.name">
          <input hlmInput type="text" autocomplete="off" [formField]="form.name" />
        </ft-field>
        <fieldset class="grid gap-2">
          <legend class="mb-2 text-sm font-medium">
            Primeras tareas y sus Pomodoros
            <span class="text-muted-foreground font-normal">({{ total() }} en total)</span>
          </legend>
          @for (task of form.tasks; track task; let i = $index) {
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
                [disabled]="model().tasks.length === 1"
                (click)="removeTask(i)"
              >
                <ng-icon name="lucideX" />
              </button>
            </div>
          }
          <p class="text-destructive text-sm empty:hidden" aria-live="polite">
            {{ taskMessage() }}
          </p>
          <button hlmBtn type="button" variant="ghost" class="w-fit" (click)="addTask()">
            <ng-icon name="lucidePlus" /> Otra tarea
          </button>
        </fieldset>
      }
      <ft-form-error [of]="form" />
      <hlm-dialog-footer>
        <button hlmBtn type="button" variant="outline" (click)="ref.close()">Cancelar</button>
        <button hlmBtn type="submit" [disabled]="form().submitting()">
          {{ target() === 'task' ? 'Convertir en tarea' : 'Convertir en proyecto' }}
        </button>
      </hlm-dialog-footer>
    </form>
  `,
})
export class ConvertDialog {
  private readonly api = inject(ConversionApi);
  protected readonly ref = inject<BrnDialogRef<boolean>>(BrnDialogRef);
  protected readonly context = injectBrnDialogContext<ConvertDialogContext>();
  protected readonly projects = projectsResource();

  protected readonly targets = [
    { value: 'task' as const, label: 'Una tarea' },
    { value: 'project' as const, label: 'Un proyecto' },
  ];
  protected readonly target = signal<Target>('task');
  protected readonly projectHint = computed(() =>
    this.projects.hasValue() &&
    this.projects.status() === 'resolved' &&
    !this.projects.value().length
      ? 'Aún no tienes proyectos. Conviértelo en uno.'
      : '',
  );

  protected readonly model = signal({
    projectId: '',
    estimatedPomodoros: 1,
    name: this.context.item.title.slice(0, 100),
    tasks: [{ name: '', estimatedPomodoros: 1 }],
  });

  protected readonly form = form(
    this.model,
    (path) => {
      applyWhen(
        path,
        () => this.target() === 'task',
        (task) => {
          required(task.projectId, { message: 'Elige en qué proyecto va.' });
          required(task.estimatedPomodoros, { message: 'Estima entre 1 y 100 Pomodoros.' });
          min(task.estimatedPomodoros, 1, { message: 'El mínimo es 1.' });
          max(task.estimatedPomodoros, 100, { message: 'El máximo es 100.' });
        },
      );
      applyWhen(
        path,
        () => this.target() === 'project',
        (project) => {
          required(project.name, { message: 'Ponle un nombre al proyecto.' });
          maxLength(project.name, 100, { message: 'Usa 100 caracteres o menos.' });
          applyEach(project.tasks, (task) => {
            required(task.name, { message: 'Ponle un nombre a cada tarea.' });
            maxLength(task.name, 200, { message: 'Usa 200 caracteres o menos por tarea.' });
            required(task.estimatedPomodoros, { message: 'Estima cada tarea.' });
            min(task.estimatedPomodoros, 1, { message: 'Estima entre 1 y 100 Pomodoros.' });
            max(task.estimatedPomodoros, 100, { message: 'Estima entre 1 y 100 Pomodoros.' });
          });
        },
      );
    },
    { submission: { action: onSubmit(() => this.convert()) } },
  );

  protected readonly total = computed(() =>
    plural(
      this.model().tasks.reduce((sum, task) => sum + (task.estimatedPomodoros || 0), 0),
      'Pomodoro',
      'Pomodoros',
    ),
  );
  protected readonly taskMessage = computed(() => {
    for (const task of this.form.tasks) {
      const failed = [task.name(), task.estimatedPomodoros()].find(
        (field) => field.touched() && field.invalid(),
      );
      if (failed) return failed.errors()[0]?.message;
    }
    return undefined;
  });

  protected addTask(): void {
    this.model.update((model) => ({
      ...model,
      tasks: [...model.tasks, { name: '', estimatedPomodoros: 1 }],
    }));
  }

  protected removeTask(index: number): void {
    this.model.update((model) => ({ ...model, tasks: model.tasks.toSpliced(index, 1) }));
  }

  private async convert(): Promise<void> {
    const { projectId, estimatedPomodoros, name, tasks } = this.model();
    const { kind, item } = this.context;
    if (this.target() === 'task') {
      await this.api.toTask(kind, item.id, { projectId, estimatedPomodoros });
    } else {
      await this.api.toProject(kind, item.id, { name, tasks });
    }
    this.ref.close(true);
  }
}
