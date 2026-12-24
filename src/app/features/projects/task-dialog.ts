import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, max, maxLength, min, required } from '@angular/forms/signals';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButton } from '@ui/button';
import { HlmDialogFooter, HlmDialogHeader, HlmDialogTitle } from '@ui/dialog';
import { HlmInput } from '@ui/input';
import { HlmTextarea } from '@ui/textarea';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
import { ProjectsApi } from './projects-api';
import type { Task, TaskInput } from './projects.types';

export interface TaskDialogContext {
  projectId: string;
  task?: Task;
}

@Component({
  selector: 'ft-task-dialog',
  imports: [
    FormField,
    FormRoot,
    HlmButton,
    HlmDialogHeader,
    HlmDialogTitle,
    HlmDialogFooter,
    HlmInput,
    HlmTextarea,
    FormError,
    FormFieldLayout,
  ],
  template: `
    <hlm-dialog-header>
      <h2 hlmDialogTitle>{{ context.task ? 'Editar tarea' : 'Nueva tarea' }}</h2>
    </hlm-dialog-header>
    <form [formRoot]="form" class="mt-5 grid gap-5">
      <ft-field label="Nombre" [of]="form.name">
        <input hlmInput type="text" autocomplete="off" [formField]="form.name" />
      </ft-field>
      <ft-field
        label="Pomodoros estimados"
        hint="¿Cuántas sesiones crees que te llevará?"
        [of]="form.estimatedPomodoros"
      >
        <input
          hlmInput
          type="number"
          inputmode="numeric"
          class="max-w-28"
          [formField]="form.estimatedPomodoros"
        />
      </ft-field>
      <ft-field label="Descripción" [optional]="true" [of]="form.description">
        <textarea hlmTextarea rows="3" [formField]="form.description"></textarea>
      </ft-field>
      <ft-form-error [of]="form" />
      <hlm-dialog-footer>
        <button hlmBtn type="button" variant="outline" (click)="ref.close()">Cancelar</button>
        <button hlmBtn type="submit" [disabled]="form().submitting()">
          {{ context.task ? 'Guardar cambios' : 'Crear tarea' }}
        </button>
      </hlm-dialog-footer>
    </form>
  `,
})
export class TaskDialog {
  private readonly api = inject(ProjectsApi);
  protected readonly ref = inject<BrnDialogRef<Task>>(BrnDialogRef);
  protected readonly context = injectBrnDialogContext<TaskDialogContext>();

  private readonly model = signal<TaskInput>({
    name: this.context.task?.name ?? '',
    description: this.context.task?.description ?? '',
    estimatedPomodoros: this.context.task?.estimatedPomodoros ?? 1,
  });
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.name, { message: 'Ponle un nombre a la tarea.' });
      maxLength(path.name, 200, { message: 'Usa 200 caracteres o menos.' });
      maxLength(path.description, 2000, { message: 'Usa 2000 caracteres o menos.' });
      required(path.estimatedPomodoros, { message: 'Escribe un número del 1 al 100.' });
      min(path.estimatedPomodoros, 1, { message: 'El mínimo es 1.' });
      max(path.estimatedPomodoros, 100, { message: 'El máximo es 100.' });
    },
    {
      submission: {
        action: onSubmit(async () => {
          const input = this.model();
          const { task, projectId } = this.context;
          this.ref.close(
            task
              ? await this.api.updateTask(task.id, input)
              : await this.api.createTask(projectId, input),
          );
        }),
      },
    },
  );
}
