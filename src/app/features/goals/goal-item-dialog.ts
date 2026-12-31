import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButton } from '@ui/button';
import { HlmDialogFooter, HlmDialogHeader, HlmDialogTitle } from '@ui/dialog';
import { HlmInput } from '@ui/input';
import { NativeSelect } from '@components/native-select';
import { notifySuccess } from '@lib/feedback';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
import { GoalsApi } from './goals-api';
import type { GoalItem, GoalItemInput } from './goals.types';

export interface GoalItemDialogContext {
  sections: readonly { id: string; label: string }[];
  sectionId: string;
  item?: GoalItem;
}

@Component({
  selector: 'ft-goal-item-dialog',
  imports: [
    FormField,
    FormRoot,
    HlmButton,
    HlmDialogHeader,
    HlmDialogTitle,
    HlmDialogFooter,
    HlmInput,
    NativeSelect,
    FormError,
    FormFieldLayout,
  ],
  template: `
    <hlm-dialog-header>
      <h2 hlmDialogTitle>{{ context.item ? 'Editar meta' : 'Nueva meta' }}</h2>
    </hlm-dialog-header>
    <form [formRoot]="form" class="mt-5 grid gap-5">
      <ft-field label="¿Qué quieres hacer?" [of]="form.title">
        <input hlmInput type="text" autocomplete="off" [formField]="form.title" />
      </ft-field>
      <div class="grid gap-5 sm:grid-cols-2">
        <ft-field label="Sección" [of]="form.sectionId">
          <select ftSelect [formField]="form.sectionId">
            @for (section of context.sections; track section.id) {
              <option [value]="section.id">{{ section.label }}</option>
            }
          </select>
        </ft-field>
        <ft-field label="Fecha" [optional]="true" [of]="form.date">
          <input hlmInput type="date" [formField]="form.date" />
        </ft-field>
      </div>
      <label class="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          class="accent-primary mt-1 size-4 shrink-0"
          [formField]="form.recurring"
        />
        <span>
          <span class="font-medium">Repetir cada año</span>
          <span class="text-muted-foreground block"
            >Se copia sola a la lista del año siguiente.</span
          >
        </span>
      </label>
      <ft-form-error [of]="form" />
      <hlm-dialog-footer>
        <button hlmBtn type="button" variant="outline" (click)="ref.close()">Cancelar</button>
        <button hlmBtn type="submit" [disabled]="form().submitting()">
          {{ context.item ? 'Guardar cambios' : 'Añadir meta' }}
        </button>
      </hlm-dialog-footer>
    </form>
  `,
})
export class GoalItemDialog {
  private readonly api = inject(GoalsApi);
  protected readonly ref = inject<BrnDialogRef<GoalItem>>(BrnDialogRef);
  protected readonly context = injectBrnDialogContext<GoalItemDialogContext>();

  private readonly model = signal<GoalItemInput>({
    title: this.context.item?.title ?? '',
    date: this.context.item?.date ?? '',
    recurring: this.context.item?.recurring ?? false,
    sectionId: this.context.sectionId,
  });
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.title, { message: 'Escribe qué quieres hacer.' });
      maxLength(path.title, 200, { message: 'Usa 200 caracteres o menos.' });
    },
    {
      submission: {
        action: onSubmit(async () => {
          const { item } = this.context;
          const input = this.model();
          if (!item) this.ref.close(await this.api.createItem(input));
          else {
            const { sectionId, ...rest } = input;
            this.ref.close(
              await this.api.updateItem(item.id, sectionId === item.sectionId ? rest : input),
            );
          }
          notifySuccess(item ? 'Meta actualizada.' : 'Meta añadida.');
        }),
      },
    },
  );
}
