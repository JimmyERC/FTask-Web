import { inputBinding, outputBinding, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PlanRow } from './plan-row';
import type { PlanItem } from './plans.types';

const ITEM: PlanItem = {
  id: 'i1',
  title: 'Pagar la luz',
  date: '2026-12-20',
  position: 0,
  done: false,
  doneAt: null,
  createdAt: '2026-12-01T00:00:00Z',
  projectId: null,
  taskId: null,
};

describe('PlanRow', () => {
  const toggled = vi.fn();

  async function render(changes: Partial<PlanItem> = {}, readonly = false) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const item = signal({ ...ITEM, ...changes });
    const fixture = TestBed.createComponent(PlanRow, {
      bindings: [
        inputBinding('item', item),
        inputBinding('today', () => '2026-12-23'),
        inputBinding('readonly', () => readonly),
        outputBinding('toggled', toggled),
      ],
    });
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    return { host, checkbox: host.querySelector<HTMLButtonElement>('[role=checkbox]')! };
  }

  beforeEach(() => toggled.mockClear());

  it('warns about a date that already passed and can be marked', async () => {
    const { host, checkbox } = await render();
    expect(host.textContent).toContain('ya pasó');
    checkbox.click();
    expect(toggled).toHaveBeenCalledOnce();
  });

  it('cannot be marked by hand while it follows a project', async () => {
    const { host, checkbox } = await render({ projectId: 'p1' });
    expect(host.textContent).toContain('Ver proyecto');
    checkbox.click();
    expect(toggled).not.toHaveBeenCalled();
  });

  it('has no actions in a closed list', async () => {
    const { host, checkbox } = await render({}, true);
    checkbox.click();
    expect(toggled).not.toHaveBeenCalled();
    expect(host.querySelector('[aria-label^="Más acciones"]')).toBeNull();
    expect(host.textContent).not.toContain('ya pasó');
  });
});
