import { Directive } from '@angular/core';
import { BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';
import { BrnInput } from '@spartan-ng/brain/input';
import { classes } from '@ui/utils';

/** The system select with the look of the other fields: best on phones and with a keyboard. */
@Directive({
  selector: 'select[ftSelect]',
  hostDirectives: [
    { directive: BrnInput, inputs: ['id'] },
    { directive: BrnFieldControlDescribedBy, inputs: ['aria-describedby'] },
  ],
})
export class NativeSelect {
  constructor() {
    classes(
      () =>
        'border-input bg-card focus-visible:border-ring focus-visible:ring-ring/50 data-[matches-spartan-invalid=true]:border-destructive h-9 w-full min-w-0 rounded-md border px-2 text-sm shadow-xs outline-none focus-visible:ring-3 disabled:opacity-50',
    );
  }
}
