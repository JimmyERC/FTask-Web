import { Component, resourceFromSnapshots, type ResourceSnapshot, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { formatClock, formatMinutes, parseDay, toDay, todayIn } from './dates';
import { estimate } from './estimate';
import { provideEventModifiers } from './events/modifier-event.plugin';
import { withPreviousValue } from './resource';

describe('dates', () => {
  it('formats durations and the clock', () => {
    expect([0, 45, 60, 95].map(formatMinutes)).toEqual(['0 min', '45 min', '1 h', '1 h 35 min']);
    expect(formatClock(25 * 60_000)).toBe('25:00');
    expect(formatClock(59_001)).toBe('01:00');
    expect(formatClock(3_600_000)).toBe('1:00:00');
    expect(formatClock(-5)).toBe('00:00');
  });

  it('does not move a calendar day with the time zone', () => {
    expect(toDay(parseDay('2026-12-31'))).toBe('2026-12-31');
  });

  it("uses the user's time zone to know which day it is", () => {
    const now = new Date('2027-01-01T03:00:00Z');
    expect(todayIn('America/El_Salvador', now)).toBe('2026-12-31');
    expect(todayIn('Europe/Madrid', now)).toBe('2027-01-01');
  });
});

describe('estimate', () => {
  const plan = {
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    longBreakInterval: 4,
  };

  // The examples of docs/API.md, so both sides give the same hour.
  it.each([
    [0, 0, 0, 0],
    [1, 0, 0, 25],
    [4, 3, 0, 115],
    [5, 3, 1, 155],
  ])('%i Pomodoros', (pomodoros, shortBreaks, longBreaks, totalMinutes) => {
    expect(estimate(pomodoros, plan)).toMatchObject({ shortBreaks, longBreaks, totalMinutes });
  });
});

describe('withPreviousValue', () => {
  it('keeps the last value while the next one loads', () => {
    const source = signal<ResourceSnapshot<string | undefined>>({
      status: 'loading',
      value: undefined,
    });
    const kept = TestBed.runInInjectionContext(() =>
      withPreviousValue(resourceFromSnapshots(source)),
    );
    expect(kept.hasValue()).toBe(false);
    source.set({ status: 'resolved', value: 'semana' });
    expect(kept.value()).toBe('semana');
    source.set({ status: 'loading', value: undefined });
    expect([kept.status(), kept.value()]).toEqual(['loading', 'semana']);
    source.set({ status: 'resolved', value: 'mes' });
    expect(kept.value()).toBe('mes');
  });
});

describe('event modifiers', () => {
  @Component({
    template: `
      <div (click)="outer()">
        <a href="#x" (click.stop.prevent)="inner()">x</a>
      </div>
    `,
  })
  class Host {
    readonly outer = vi.fn();
    readonly inner = vi.fn();
  }

  it('stops and prevents before calling the handler', async () => {
    TestBed.configureTestingModule({ providers: [provideEventModifiers()] });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    (fixture.nativeElement as HTMLElement).querySelector('a')?.dispatchEvent(click);
    expect(fixture.componentInstance.inner).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.outer).not.toHaveBeenCalled();
    expect(click.defaultPrevented).toBe(true);
  });
});
