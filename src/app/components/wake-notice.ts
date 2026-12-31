import { Component, inject } from '@angular/core';
import { ApiWake } from '@lib/api/api-wake';

/** Explains the wait while the API restarts, for example after an update. The live region is always there so readers announce it. */
@Component({
  selector: 'ft-wake-notice',
  host: {
    role: 'status',
    class: 'pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center',
  },
  template: `
    @if (waking()) {
      <p
        class="bg-popover text-popover-foreground shadow-card flex items-center gap-3 rounded-2xl border px-5 py-3 text-sm"
      >
        <span
          class="border-track border-t-primary-ink size-5 shrink-0 animate-spin rounded-full border-2 motion-reduce:animate-none"
          aria-hidden="true"
        ></span>
        FTask se está reiniciando. Seguirá solo en un par de minutos.
      </p>
    }
  `,
})
export class WakeNotice {
  protected readonly waking = inject(ApiWake).waking;
}
