import { inputBinding, signal, twoWayBinding } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FilterTabs } from './filter-tabs';

describe('FilterTabs', () => {
  it('tells which filter is on and changes it', async () => {
    const value = signal('open');
    const fixture = TestBed.createComponent(FilterTabs<string>, {
      bindings: [
        inputBinding('label', () => 'Estado'),
        inputBinding('tabs', () => [
          { value: 'open', label: 'Abiertos', count: 0 },
          { value: 'done', label: 'Completados' },
        ]),
        twoWayBinding('value', value),
      ],
    });
    await fixture.whenStable();
    const buttons = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button'),
    ];
    const pressed = () => buttons.map((button) => button.getAttribute('aria-pressed'));
    expect(pressed()).toEqual(['true', 'false']);
    expect(buttons[0].textContent).toContain('0');

    buttons[1].click();
    await fixture.whenStable();
    expect(value()).toBe('done');
    expect(pressed()).toEqual(['false', 'true']);
  });
});
