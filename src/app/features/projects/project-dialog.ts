import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButton } from '@ui/button';
import { HlmDialogFooter, HlmDialogHeader, HlmDialogTitle } from '@ui/dialog';
import { HlmInput } from '@ui/input';
import { HlmTextarea } from '@ui/textarea';
import { notifySuccess } from '@lib/feedback';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
import { ProjectsApi } from './projects-api';
import type { Project, ProjectInput } from './projects.types';

export interface ProjectDialogContext {
  project?: Project;
}

@Component({
  selector: 'ft-project-dialog',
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
      <h2 hlmDialogTitle>{{ project ? 'Editar proyecto' : 'Nuevo proyecto' }}</h2>
    </hlm-dialog-header>
    <form [formRoot]="form" class="mt-5 grid gap-5">
      <ft-field label="Nombre" [of]="form.name">
        <input hlmInput type="text" autocomplete="off" [formField]="form.name" />
      </ft-field>
      <ft-field label="Descripción" [optional]="true" [of]="form.description">
        <textarea hlmTextarea rows="3" [formField]="form.description"></textarea>
      </ft-field>
      <ft-form-error [of]="form" />
      <hlm-dialog-footer>
        <button hlmBtn type="button" variant="outline" (click)="ref.close()">Cancelar</button>
        <button hlmBtn type="submit" [disabled]="form().submitting()">
          {{ project ? 'Guardar cambios' : 'Crear proyecto' }}
        </button>
      </hlm-dialog-footer>
    </form>
  `,
})
export class ProjectDialog {
  private readonly api = inject(ProjectsApi);
  protected readonly ref = inject<BrnDialogRef<Project>>(BrnDialogRef);
  protected readonly project = injectBrnDialogContext<ProjectDialogContext>().project;

  private readonly model = signal<ProjectInput>({
    name: this.project?.name ?? '',
    description: this.project?.description ?? '',
  });
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.name, { message: 'Ponle un nombre al proyecto.' });
      maxLength(path.name, 100, { message: 'Usa 100 caracteres o menos.' });
      maxLength(path.description, 1000, { message: 'Usa 1000 caracteres o menos.' });
    },
    {
      submission: {
        action: onSubmit(async () => {
          const input = this.model();
          this.ref.close(
            this.project
              ? await this.api.updateProject(this.project.id, input)
              : await this.api.createProject(input),
          );
          notifySuccess(this.project ? 'Proyecto actualizado.' : 'Proyecto creado.');
        }),
      },
    },
  );
}
