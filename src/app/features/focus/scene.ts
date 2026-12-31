import { Component, input } from '@angular/core';
import type { SceneId } from './focus-prefs';

/**
 * The background of the focus page, drawn with the brand colours. Focus is a
 * sunset and breaks are the night; the colours cross over when the phase changes.
 */
@Component({
  selector: 'ft-scene',
  host: {
    'aria-hidden': 'true',
    '[attr.data-rest]': 'rest()',
    '[class.still]': '!running()',
  },
  template: `
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
      @switch (scene()) {
        @case ('dunes') {
          <circle class="c1 sun" cx="1130" cy="330" r="150" />
          <path
            class="c2 drift slow"
            d="M-200 560C100 430 330 470 620 560S1180 690 1800 470V1000H-200Z"
          />
          <path
            class="c3 drift"
            d="M-200 690C160 560 420 720 780 700S1340 540 1800 640V1000H-200Z"
          />
          <path
            class="c4 drift slow back"
            d="M-200 800C240 710 520 840 900 800S1460 700 1800 770V1000H-200Z"
          />
        }
        @case ('tide') {
          <circle class="c1" cx="800" cy="520" r="250" />
          @for (wave of waves; track wave.y) {
            <g [attr.transform]="'translate(0 ' + wave.y + ')'">
              <path
                class="flow"
                [class]="wave.tone"
                [style.animation-duration.s]="wave.seconds"
                d="M-800 0q100-46 200 0t200 0 200 0 200 0 200 0 200 0 200 0 200 0 200 0 200 0 200 0 200 0V600H-800Z"
              />
            </g>
          }
        }
        @case ('orbit') {
          <g transform="translate(800 450)">
            @for (orbit of orbits; track orbit.r) {
              <circle class="path" [attr.r]="orbit.r" />
              <g [attr.transform]="'rotate(' + orbit.from + ')'">
                <g class="spin" [style.animation-duration.s]="orbit.seconds">
                  <circle [class]="orbit.tone" [attr.cx]="orbit.r" [attr.r]="orbit.size" />
                </g>
              </g>
            }
          </g>
        }
      }
    </svg>
  `,
  styleUrl: './scene.css',
})
export class Scene {
  readonly scene = input.required<SceneId>();
  readonly rest = input(false);
  /** It rests while the timer does, which also saves battery. */
  readonly running = input(false);

  protected readonly waves = [
    { y: 560, seconds: 26, tone: 'c2' },
    { y: 650, seconds: 19, tone: 'c3' },
    { y: 745, seconds: 14, tone: 'c4' },
  ];
  protected readonly orbits = [
    { r: 330, from: 205, seconds: 60, size: 22, tone: 'c1' },
    { r: 450, from: -28, seconds: 95, size: 44, tone: 'c2' },
    { r: 590, from: 160, seconds: 140, size: 30, tone: 'c4' },
    { r: 740, from: 12, seconds: 200, size: 70, tone: 'c3' },
  ];
}
