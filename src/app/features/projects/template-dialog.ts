import { Component, inject, signal } from '@angular/core';
import { apply, form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButton } from '@ui/button';
import { HlmDialogDescription, HlmDialogFooter, HlmDialogHeader, HlmDialogTitle } from '@ui/dialog';
import { HlmInput } from '@ui/input';
import { notifySuccess } from '@lib/feedback';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
import { newTaskRow, TaskRows, taskRowsSchema } from './task-rows';
import { TemplatesApi } from './templates-api';
import type { TaskTemplate, TemplateInput } from './templates.types';

export interface TemplateDialogContext {
  /** Set to edit it. */
  template?: TaskTemplate;
  /** The tasks a new template starts with. */
  tasks?: TaskTemplate['tasks'];
}

@Component({
  selector: 'ft-template-dialog',
  imports: [
    FormField,
    FormRoot,
    HlmButton,
    HlmDialogDescription,
    HlmDialogFooter,
    HlmDialogHeader,
    HlmDialogTitle,
    HlmInput,
    FormError,
    FormFieldLayout,
    TaskRows,
  ],
  template: `
    <hlm-dialog-header>
      <h2 hlmDialogTitle>{{ context.template ? 'Editar plantilla' : 'Nueva plantilla' }}</h2>
      <p hlmDialogDescription>
        {{
          context.template
            ? 'Las tareas que ya añadiste con ella no cambian.'
            : 'Guarda las tareas que repites para añadirlas juntas.'
        }}
      </p>
    </hlm-dialog-header>
    <form [formRoot]="form" class="mt-5 grid gap-5">
      <ft-field label="Nombre de la plantilla" [of]="form.name">
        <input hlmInput type="text" autocomplete="off" [formField]="form.name" />
      </ft-field>
      <ft-task-rows legend="Tareas y sus Pomodoros" [rows]="form.tasks" />
      <ft-form-error [of]="form" />
      <hlm-dialog-footer>
        <button hlmBtn type="button" variant="outline" (click)="ref.close()">Cancelar</button>
        <button hlmBtn type="submit" [disabled]="form().submitting()">Guardar plantilla</button>
      </hlm-dialog-footer>
    </form>
  `,
})
export class TemplateDialog {
  private readonly api = inject(TemplatesApi);
  protected readonly ref = inject<BrnDialogRef<TaskTemplate>>(BrnDialogRef);
  protected readonly context = injectBrnDialogContext<TemplateDialogContext>();

  private readonly model = signal<TemplateInput>({
    name: this.context.template?.name ?? '',
    tasks: this.startingTasks(),
  });
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.name, { message: 'Ponle un nombre a la plantilla.' });
      maxLength(path.name, 100, { message: 'Usa 100 caracteres o menos.' });
      apply(path.tasks, taskRowsSchema);
    },
    {
      submission: {
        action: onSubmit(async () => {
          const { template } = this.context;
          this.ref.close(
            template
              ? await this.api.update(template.id, this.model())
              : await this.api.create(this.model()),
          );
          notifySuccess(template ? 'Plantilla actualizada.' : 'Plantilla creada.');
        }),
      },
    },
  );

  private startingTasks(): TemplateInput['tasks'] {
    const tasks = this.context.template?.tasks ?? this.context.tasks ?? [];
    return tasks.length
      ? tasks.map(({ name, description, estimatedPomodoros }) => ({
          name,
          description: description ?? '',
          estimatedPomodoros,
        }))
      : [newTaskRow()];
  }
}
