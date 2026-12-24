import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { DIALOG_DATA } from '@angular/cdk/dialog';
import { TemplatesDialog } from './templates-dialog';

const TEMPLATE = {
  id: 't1',
  name: 'Rutina',
  tasks: [
    { name: 'Repasar', description: null, estimatedPomodoros: 2 },
    { name: 'Ejercicios', description: null, estimatedPomodoros: 1 },
  ],
  createdAt: '2026-12-24T00:00:00Z',
};

describe('TemplatesDialog', () => {
  async function render(projectId: string | null) {
    const close = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: BrnDialogRef,
          useValue: {
            close,
            registerTitle: vi.fn(),
            registerDescription: vi.fn(),
            unregisterTitle: vi.fn(),
            unregisterDescription: vi.fn(),
          },
        },
        { provide: DIALOG_DATA, useValue: { projectId, tasks: [] } },
      ],
    });
    const fixture = TestBed.createComponent(TemplatesDialog);
    const backend = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    backend.expectOne('/api/v1/task-templates').flush([TEMPLATE]);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const add = host.querySelector<HTMLButtonElement>('[aria-label^="Añadir las tareas"]')!;
    return { host, add, backend, close, fixture };
  }

  it.each(['p1', null])('adds the tasks where the list is (project %s)', async (projectId) => {
    const { host, add, backend, close, fixture } = await render(projectId);
    expect(host.textContent).toContain('2 tareas, 3 Pomodoros: Repasar, Ejercicios');

    add.click();
    const request = backend.expectOne('/api/v1/task-templates/t1/apply');
    expect(request.request.body).toEqual({ projectId });
    request.flush([]);
    await fixture.whenStable();
    expect(close).toHaveBeenCalledWith(true);
  });

  it('stays open when the API fails', async () => {
    const { add, backend, close, fixture } = await render('p1');
    add.click();
    backend
      .expectOne('/api/v1/task-templates/t1/apply')
      .flush(null, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    expect(close).not.toHaveBeenCalled();
    expect(add.disabled).toBe(false);
  });
});
