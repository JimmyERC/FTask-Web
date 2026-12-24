import { Component, input } from '@angular/core';
import { type FieldTree, FormField } from '@angular/forms/signals';
import { HlmInputOtpImports } from '@ui/input-otp';
import { FormFieldLayout } from '@lib/forms/form-field';

/** The six boxes for the codes that arrive by email. */
@Component({
  selector: 'ft-code-input',
  imports: [FormField, HlmInputOtpImports, FormFieldLayout],
  template: `
    <ft-field label="Código de 6 números" [of]="field()">
      <hlm-input-otp [length]="6" slotPattern="[0-9]" [formField]="field()">
        <hlm-input-otp-group class="w-full">
          @for (index of slots; track index) {
            <hlm-input-otp-slot class="font-display h-13 flex-1 text-2xl" [index]="index" />
          }
        </hlm-input-otp-group>
      </hlm-input-otp>
    </ft-field>
  `,
})
export class CodeInput {
  readonly field = input.required<FieldTree<string>>();
  protected readonly slots = [0, 1, 2, 3, 4, 5];
}
