import { Component, computed, input, signal } from '@angular/core';
import { percent } from '@lib/text';

export interface Share {
  label: string;
  value: number;
  /** What the legend shows, for example `2 h 5 min`. */
  text: string;
  color: string;
}

/** Parts of a whole: one bar in segments and a legend with every value and its share. */
@Component({
  selector: 'ft-share-bar',
  template: `
    <div class="flex h-7 gap-0.5" aria-hidden="true" (pointerleave)="active.set('')">
      @for (part of parts(); track part.label) {
        @if (part.value) {
          <span
            class="min-w-1 first:rounded-l-[4px] last:rounded-r-[4px] transition-[flex-grow,opacity] duration-500 ease-(--ease-out-quint)"
            [style.flex-grow]="part.value"
            [style.flex-basis]="0"
            [style.background]="part.color"
            [class.opacity-35]="active() && active() !== part.label"
            (pointerenter)="active.set(part.label)"
          ></span>
        }
      }
    </div>
    <ul class="mt-4 grid gap-1 text-sm">
      @for (part of parts(); track part.label) {
        <li
          class="flex items-center gap-2 rounded-md px-2 py-1 transition-colors"
          [class.bg-muted]="active() === part.label"
        >
          <span class="size-2.5 shrink-0 rounded-[3px]" [style.background]="part.color"></span>
          <span class="flex-1">{{ part.label }}</span>
          <span class="tabular font-medium">{{ part.text }}</span>
          <span class="text-muted-foreground tabular w-12 text-right">{{ part.share }}%</span>
        </li>
      }
    </ul>
  `,
})
export class ShareBar {
  readonly shares = input.required<readonly Share[]>();
  protected readonly active = signal('');
  protected readonly parts = computed(() => {
    const total = this.shares().reduce((sum, { value }) => sum + value, 0);
    return this.shares().map((part) => ({ ...part, share: percent(part.value, total) }));
  });
}
