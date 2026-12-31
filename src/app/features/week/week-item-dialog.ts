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
import { WeekApi } from './week-api';
import { CATEGORIES, type Category, type WeekItem, type WeekItemInput } from './week.types';

export interface WeekItemDialogContext {
  item?: WeekItem;
  category?: Category;
}

@Component({
  selector: 'ft-week-item-dialog',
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
      <h2 hlmDialogTitle>{{ context.item ? 'Editar tarea' : 'Nueva tarea de la semana' }}</h2>
    </hlm-dialog-header>
    <form [formRoot]="form" class="mt-5 grid gap-5">
      <ft-field label="¿Qué quieres hacer?" [of]="form.title">
        <input hlmInput type="text" autocomplete="off" [formField]="form.title" />
      </ft-field>
      <div class="grid gap-5 sm:grid-cols-2">
        <ft-field label="Grupo" [of]="form.category">
          <select ftSelect [formField]="form.category">
            @for (category of categories; track category.id) {
              <option [value]="category.id">{{ category.label }}</option>
            }
          </select>
        </ft-field>
        <ft-field label="Fecha" [optional]="true" [of]="form.date">
          <input hlmInput type="date" [formField]="form.date" />
        </ft-field>
      </div>
      <ft-form-error [of]="form" />
      <hlm-dialog-footer>
        <button hlmBtn type="button" variant="outline" (click)="ref.close()">Cancelar</button>
        <button hlmBtn type="submit" [disabled]="form().submitting()">
          {{ context.item ? 'Guardar cambios' : 'Añadir a la semana' }}
        </button>
      </hlm-dialog-footer>
    </form>
  `,
})
export class WeekItemDialog {
  private readonly api = inject(WeekApi);
  protected readonly ref = inject<BrnDialogRef<WeekItem>>(BrnDialogRef);
  protected readonly context = injectBrnDialogContext<WeekItemDialogContext>();
  protected readonly categories = CATEGORIES;

  private readonly model = signal<WeekItemInput>({
    title: this.context.item?.title ?? '',
    date: this.context.item?.date ?? '',
    category: this.context.item?.category ?? this.context.category ?? 'GENERAL',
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
          if (!item) this.ref.close(await this.api.create(input));
          else {
            // Sending the same group would not move it, but it says what changed.
            const { category, ...rest } = input;
            this.ref.close(
              await this.api.update(item.id, category === item.category ? rest : input),
            );
          }
          notifySuccess(item ? 'Tarea actualizada.' : 'Tarea añadida a la semana.');
        }),
      },
    },
  );
}
