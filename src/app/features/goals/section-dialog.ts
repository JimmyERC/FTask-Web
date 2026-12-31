import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButton } from '@ui/button';
import { HlmDialogFooter, HlmDialogHeader, HlmDialogTitle } from '@ui/dialog';
import { HlmInput } from '@ui/input';
import { notifySuccess } from '@lib/feedback';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
import { GoalsApi } from './goals-api';
import type { GoalSection, SectionInput } from './goals.types';

export interface SectionDialogContext {
  year: number;
  section?: GoalSection;
  /** The section that will hold the new subsection. */
  parent?: GoalSection;
}

@Component({
  selector: 'ft-section-dialog',
  imports: [
    FormField,
    FormRoot,
    HlmButton,
    HlmDialogHeader,
    HlmDialogTitle,
    HlmDialogFooter,
    HlmInput,
    FormError,
    FormFieldLayout,
  ],
  template: `
    <hlm-dialog-header>
      <h2 hlmDialogTitle>{{ title }}</h2>
    </hlm-dialog-header>
    <form [formRoot]="form" class="mt-5 grid gap-5">
      <div class="grid grid-cols-[1fr_6rem] items-start gap-4">
        <ft-field label="Nombre" [of]="form.name">
          <input hlmInput type="text" autocomplete="off" [formField]="form.name" />
        </ft-field>
        <ft-field label="Emoji" [of]="form.icon">
          <input
            hlmInput
            type="text"
            autocomplete="off"
            class="text-center"
            [formField]="form.icon"
          />
        </ft-field>
      </div>
      <ft-form-error [of]="form" />
      <hlm-dialog-footer>
        <button hlmBtn type="button" variant="outline" (click)="ref.close()">Cancelar</button>
        <button hlmBtn type="submit" [disabled]="form().submitting()">
          {{ context.section ? 'Guardar cambios' : 'Crear' }}
        </button>
      </hlm-dialog-footer>
    </form>
  `,
})
export class SectionDialog {
  private readonly api = inject(GoalsApi);
  protected readonly ref = inject<BrnDialogRef<GoalSection>>(BrnDialogRef);
  protected readonly context = injectBrnDialogContext<SectionDialogContext>();
  protected readonly title = this.context.section
    ? 'Editar sección'
    : this.context.parent
      ? `Nueva subsección de ${this.context.parent.name}`
      : 'Nueva sección';

  private readonly model = signal<SectionInput>({
    name: this.context.section?.name ?? '',
    icon: this.context.section?.icon ?? '',
  });
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.name, { message: 'Ponle un nombre.' });
      maxLength(path.name, 100, { message: 'Usa 100 caracteres o menos.' });
      maxLength(path.icon, 50, { message: 'Usa un solo emoji.' });
    },
    {
      submission: {
        action: onSubmit(async () => {
          const { year, section, parent } = this.context;
          this.ref.close(
            section
              ? await this.api.updateSection(section.id, this.model())
              : await this.api.createSection(year, this.model(), parent?.id),
          );
          notifySuccess(section ? 'Sección actualizada.' : 'Sección creada.');
        }),
      },
    },
  );
}
