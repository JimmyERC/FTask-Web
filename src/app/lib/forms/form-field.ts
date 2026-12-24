import { Component, computed, effect, inject, input } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';
import { BrnFieldA11yService } from '@spartan-ng/brain/field';
import { HlmField, HlmFieldLabel } from '@ui/field';

let nextId = 0;

/**
 * Label, control, hint and error of one field. The control goes inside:
 * `<ft-field label="Correo" [of]="form.email"><input hlmInput [formField]="form.email" /></ft-field>`
 */
@Component({
  selector: 'ft-field',
  imports: [HlmFieldLabel],
  hostDirectives: [HlmField],
  template: `
    <label hlmFieldLabel>
      {{ label() }}
      @if (optional()) {
        <span class="text-muted-foreground font-normal">(opcional)</span>
      }
    </label>
    <ng-content />
    @if (message(); as message) {
      <p [id]="errorId" class="text-destructive text-sm" animate.enter="row-enter">{{ message }}</p>
    } @else if (hint()) {
      <p [id]="hintId" class="text-muted-foreground text-sm">{{ hint() }}</p>
    }
  `,
})
export class FormFieldLayout {
  readonly label = input.required<string>();
  readonly of = input.required<FieldTree<unknown>>();
  readonly hint = input('');
  readonly optional = input(false);

  private readonly a11y = inject(BrnFieldA11yService);
  private readonly id = `ft-field-${nextId++}`;
  protected readonly errorId = `${this.id}-error`;
  protected readonly hintId = `${this.id}-hint`;

  protected readonly message = computed(() => {
    const state = this.of()();
    return state.touched() ? state.errors()[0]?.message : undefined;
  });

  constructor() {
    effect(() => {
      const failed = !!this.message();
      const hinted = !failed && !!this.hint();
      if (failed) this.a11y.registerError(this.errorId);
      else this.a11y.unregisterError(this.errorId);
      if (hinted) this.a11y.registerDescription(this.hintId);
      else this.a11y.unregisterDescription(this.hintId);
    });
  }
}
