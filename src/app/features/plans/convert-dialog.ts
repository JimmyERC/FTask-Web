import { Component, inject, signal } from '@angular/core';
import {
  apply,
  applyWhen,
  form,
  FormField,
  FormRoot,
  max,
  maxLength,
  min,
  required,
} from '@angular/forms/signals';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButton } from '@ui/button';
import { HlmDialogDescription, HlmDialogFooter, HlmDialogHeader, HlmDialogTitle } from '@ui/dialog';
import { HlmInput } from '@ui/input';
import { FilterTabs } from '@components/filter-tabs';
import { NativeSelect } from '@components/native-select';
import { projectsResource } from '@features/projects/projects-api';
import { newTaskRow, TaskRows, taskRowsSchema } from '@features/projects/task-rows';
import { notifySuccess } from '@lib/feedback';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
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
    HlmButton,
    HlmDialogHeader,
    HlmDialogTitle,
    HlmDialogDescription,
    HlmDialogFooter,
    HlmInput,
    FilterTabs,
    NativeSelect,
    TaskRows,
    FormError,
    FormFieldLayout,
  ],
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
        <ft-field label="Proyecto" [of]="form.projectId">
          <select ftSelect [formField]="form.projectId">
            <option value="">Sin proyecto</option>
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
        <ft-task-rows legend="Primeras tareas y sus Pomodoros" [rows]="form.tasks" />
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

  protected readonly model = signal({
    projectId: '',
    estimatedPomodoros: 1,
    name: this.context.item.title.slice(0, 100),
    tasks: [newTaskRow()],
  });

  protected readonly form = form(
    this.model,
    (path) => {
      applyWhen(
        path,
        () => this.target() === 'task',
        (task) => {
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
          apply(project.tasks, taskRowsSchema);
        },
      );
    },
    { submission: { action: onSubmit(() => this.convert()) } },
  );

  private async convert(): Promise<void> {
    const { projectId, estimatedPomodoros, name, tasks } = this.model();
    const { kind, item } = this.context;
    if (this.target() === 'task') {
      await this.api.toTask(kind, item.id, {
        projectId: projectId || null,
        estimatedPomodoros,
      });
    } else {
      await this.api.toProject(kind, item.id, {
        name,
        tasks: tasks.map(({ name, estimatedPomodoros }) => ({ name, estimatedPomodoros })),
      });
    }
    this.ref.close(true);
    notifySuccess(this.target() === 'task' ? 'Tarea creada.' : 'Proyecto creado.');
  }
}
