import { booleanAttribute, Component, computed, input } from '@angular/core';

/** The minute marks of the clock: long on the quarters, medium every five minutes. */
const MARKS = Array.from({ length: 60 }, (_, minute) => ({
  angle: minute * 6,
  ...(minute % 15 === 0
    ? { from: 54, to: 82, width: 11 }
    : minute % 5 === 0
      ? { from: 56, to: 78, width: 7 }
      : { from: 58, to: 71, width: 3.5 }),
}));

/** Small sizes: only the twelve hours, thicker, so it still reads as a clock. */
const SMALL_MARKS = Array.from({ length: 12 }, (_, hour) => ({
  angle: hour * 30,
  ...(hour % 3 === 0 ? { from: 62, to: 100, width: 24 } : { from: 62, to: 84, width: 16 }),
}));

/**
 * The FTask logo, with the colors of the theme (`--logo-*` in styles.css).
 * Small sizes keep the ring and the hours; the minute marks would blur.
 * `public/favicon.svg` is the small drawing for the browser tab.
 */
@Component({
  selector: 'ft-logo',
  host: { class: 'block shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 512 512" class="block size-full">
      <circle cx="256" cy="256" [attr.r]="detailed() ? 244 : 256" fill="var(--logo-disc)" />
      <g stroke="var(--logo-ink)" stroke-linecap="round">
        <circle
          cx="256"
          cy="256"
          [attr.r]="detailed() ? 222 : 230"
          fill="none"
          [attr.stroke-width]="detailed() ? 11 : 20"
        />
        @for (mark of marks(); track mark.angle) {
          <line
            x1="256"
            x2="256"
            [attr.y1]="mark.from"
            [attr.y2]="mark.to"
            [attr.stroke-width]="mark.width"
            [attr.transform]="'rotate(' + mark.angle + ' 256 256)'"
          />
        }
      </g>
      <g fill="var(--logo-accent)">
        <polygon points="154,168 274,168 228,214 214,214 148,322 178,214 134,214" />
        <polygon points="208,248 262,248 242,284 202,284 182,348 134,348" />
      </g>
      <g fill="var(--logo-ink)">
        <polygon points="292,168 380,168 360,214 328,214 250,322 284,214 246,214" />
        <polygon points="316,256 286,348 236,348" />
      </g>
    </svg>
  `,
})
export class Logo {
  readonly detailed = input(false, { transform: booleanAttribute });
  protected readonly marks = computed(() => (this.detailed() ? MARKS : SMALL_MARKS));
}
