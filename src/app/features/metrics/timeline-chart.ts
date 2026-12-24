import { Component, computed, input, linkedSignal } from '@angular/core';
import { formatDay, formatMinutes } from '@lib/dates';
import { plural } from '@lib/text';
import type { Timeline } from './metrics.types';
import { minuteTicks } from './scale';

/** Focus time per day, or per month in the year. One series, so it needs no legend. */
@Component({
  selector: 'ft-timeline-chart',
  template: `
    <div class="flex h-64 gap-3 text-xs" (pointerleave)="active.set(-1)">
      <div class="text-muted-foreground relative w-12 shrink-0" aria-hidden="true">
        @for (tick of ticks(); track tick) {
          <span
            class="tabular absolute right-0 translate-y-1/2 whitespace-nowrap"
            [style.bottom.%]="(tick / top()) * 100"
          >
            {{ axis(tick) }}
          </span>
        }
      </div>
      <div class="relative min-w-0 flex-1">
        @for (tick of ticks(); track tick) {
          <span
            class="border-border absolute inset-x-0 border-t"
            [style.bottom.%]="(tick / top()) * 100"
            aria-hidden="true"
          ></span>
        }
        <ul
          class="absolute inset-0 flex"
          aria-label="Usa las flechas para recorrer el gráfico"
          (keydown)="walk($event)"
        >
          @for (bar of bars(); track bar.date; let i = $index) {
            <li class="h-full min-w-0 flex-1">
              <button
                type="button"
                class="focus-visible:outline-ring flex size-full cursor-default items-end justify-center rounded-sm px-[3px] focus-visible:outline-2"
                [class.bg-muted]="active() === i"
                [attr.aria-label]="bar.label + ': ' + bar.time + ', ' + bar.pomodoros"
                [tabindex]="i === (active() < 0 ? 0 : active()) ? 0 : -1"
                (pointerenter)="active.set(i)"
                (focus)="active.set(i)"
                (blur)="active.set(-1)"
              >
                <span
                  class="bar bg-chart-1 block w-full max-w-6 rounded-t-[4px]"
                  [style.height.%]="bar.height"
                  [style.--i]="i"
                ></span>
              </button>
            </li>
          }
        </ul>
        @if (bars()[active()]; as bar) {
          <div
            class="bg-popover text-popover-foreground shadow-float ring-border pointer-events-none absolute bottom-full z-10 mb-1 rounded-lg px-3 py-2 text-sm whitespace-nowrap ring-1"
            [style.left.%]="bar.center"
            [style.transform]="'translateX(' + -bar.center + '%)'"
          >
            <p class="font-medium first-letter:uppercase">{{ bar.label }}</p>
            <p class="flex items-center gap-2">
              <span class="bg-chart-1 h-0.5 w-3 rounded" aria-hidden="true"></span>
              <span class="font-semibold">{{ bar.time }}</span>
              <span class="text-muted-foreground">{{ bar.pomodoros }}</span>
            </p>
          </div>
        }
      </div>
    </div>
    <div class="text-muted-foreground mt-2 ml-15 flex text-xs" aria-hidden="true">
      @for (bar of bars(); track bar.date) {
        <span class="min-w-0 flex-1 text-center whitespace-nowrap">
          <span [class.max-sm:hidden]="!bar.always">
            {{ bar.tick }}<span class="max-sm:hidden">{{ bar.detail }}</span>
          </span>
        </span>
      }
    </div>
  `,
  styles: `
    .bar {
      transform-origin: bottom;
      animation: bar-in 520ms cubic-bezier(0.22, 1, 0.36, 1) calc(var(--i) * 14ms) both;
      transition: height 420ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes bar-in {
      from {
        transform: scaleY(0);
      }
    }
  `,
})
export class TimelineChart {
  readonly timeline = input.required<Timeline>();

  protected readonly active = linkedSignal({ source: this.timeline, computation: () => -1 });
  protected readonly ticks = computed(() =>
    minuteTicks(Math.max(...this.timeline().points.map(({ focusMinutes }) => focusMinutes), 0)),
  );
  protected readonly top = computed(() => this.ticks().at(-1) ?? 1);

  protected readonly bars = computed(() => {
    const { points, granularity } = this.timeline();
    const monthly = granularity === 'MONTH';
    // With a whole month, one label every few days is enough to find any of them.
    const every = points.length > 14 ? 3 : 1;
    return points.map((point, index) => ({
      date: point.date,
      label: formatDay(
        point.date,
        monthly ? { month: 'long' } : { weekday: 'long', day: 'numeric', month: 'long' },
      ),
      tick:
        index % every
          ? ''
          : formatDay(
              point.date,
              monthly
                ? { month: 'short' }
                : points.length > 7
                  ? { day: 'numeric' }
                  : { weekday: 'short' },
            ),
      detail: points.length <= 7 ? ` ${Number(point.date.slice(8))}` : '',
      always: points.length <= 7 || index % (every * 2) === 0,
      time: formatMinutes(point.focusMinutes),
      pomodoros: plural(point.completedPomodoros, 'Pomodoro', 'Pomodoros'),
      height: (point.focusMinutes / this.top()) * 100,
      center: ((index + 0.5) / points.length) * 100,
    }));
  });

  protected axis(minutes: number): string {
    if (minutes < 60) return `${minutes} min`;
    return `${minutes / 60} h`.replace('.', ',');
  }

  protected walk(event: KeyboardEvent): void {
    const last = this.bars().length - 1;
    const current = Math.max(0, this.active());
    const target = {
      ArrowRight: Math.min(last, current + 1),
      ArrowLeft: Math.max(0, current - 1),
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const buttons = (event.currentTarget as HTMLElement).querySelectorAll('button');
    buttons[target]?.focus();
  }
}
