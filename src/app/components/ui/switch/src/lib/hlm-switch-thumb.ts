import { Directive } from '@angular/core';
import { BrnSwitchThumb } from '@spartan-ng/brain/switch';
import { classes } from '@ui/utils';

@Directive({
  selector: '[hlmSwitchThumb],hlm-switch-thumb',
  exportAs: 'hlmSwitchThumb',
  hostDirectives: [BrnSwitchThumb],
  host: { 'data-slot': 'switch-thumb' },
})
export class HlmSwitchThumb {
  constructor() {
    classes(
      () =>
        'bg-background dark:data-unchecked:bg-foreground dark:data-checked:bg-primary-foreground rounded-full group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 data-unchecked:translate-x-0 data-checked:ltr:translate-x-[100%] data-checked:rtl:-translate-x-[100%] pointer-events-none mx-[2px] block ring-0 transition-transform',
    );
  }
}
