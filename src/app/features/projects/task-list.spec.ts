import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Dialogs } from '@components/dialogs';
import { FocusTimer } from '@features/focus/focus-timer';
import { looseTasksResource } from './projects-api';
import type { Task, WorkStatus } from './projects.types';
import { TaskList } from './task-list';

const task = (id: string, status: WorkStatus): Task => ({
  id,
  name: id,
  description: null,
  status,
  estimatedPomodoros: 1,
  completedPomodoros: 0,
  createdAt: '2026-12-24T00:00:00Z',
  updatedAt: '2026-12-24T00:00:00Z',
  completedAt: null,
  projectId: null,
  position: 0,
});
const OPEN = task('open', 'PENDING');
const DONE = task('done', 'COMPLETED');
const LIST = '/api/v1/tasks?withoutProject=true';

@Component({
  imports: [TaskList],
  template: `<ft-task-list
    [tasks]="tasks"
    [projectId]="projectId"
    emptyHeading="Sin tareas"
    (changed)="changes = changes + 1"
  />`,
})
class Host {
  static projectId: string | null = null;
  readonly tasks = looseTasksResource();
  readonly projectId = Host.projectId;
  changes = 0;
}

describe('TaskList', () => {
  async function render(
    tasks: Task[],
    { projectId = null as string | null, confirmed = true } = {},
  ) {
    localStorage.clear();
    Host.projectId = projectId;
    const confirm = vi.fn().mockResolvedValue(confirmed);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Dialogs, useValue: { confirm } },
      ],
    });
    const fixture = TestBed.createComponent(Host);
    const backend = TestBed.inject(HttpTestingController);
    const timer = TestBed.inject(FocusTimer);
    fixture.detectChanges();
    backend.expectOne(LIST).flush(tasks);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const clear = [...host.querySelectorAll('button')].find((button) =>
      button.textContent.includes('Limpiar terminadas'),
    );
    return { backend, clear, confirm, fixture, timer };
  }

  it('has nothing to clear without completed tasks', async () => {
    expect((await render([OPEN])).clear).toBeUndefined();
  });

  it.each([
    ['p1', '/api/v1/projects/p1/tasks/clear-completed'],
    [null, '/api/v1/tasks/clear-completed'],
  ])('clears the completed tasks of its list (project %s)', async (projectId, url) => {
    const { backend, clear, fixture, timer } = await render([OPEN, DONE], { projectId });
    timer.chooseTask(DONE);

    clear!.click();
    await vi.waitFor(() => backend.expectOne(url).flush(null));
    await vi.waitFor(() => expect(fixture.componentInstance.changes).toBe(1));

    expect(timer.task()).toBeNull();
    TestBed.tick();
    backend.expectOne(LIST).flush([OPEN]);
  });

  it('keeps the chosen task when it is still open', async () => {
    const { backend, clear, fixture, timer } = await render([OPEN, DONE]);
    timer.chooseTask(OPEN);

    clear!.click();
    await vi.waitFor(() => backend.expectOne('/api/v1/tasks/clear-completed').flush(null));
    await vi.waitFor(() => expect(fixture.componentInstance.changes).toBe(1));

    expect(timer.task()?.id).toBe('open');
  });

  it('does nothing when it is not confirmed', async () => {
    const { backend, clear, confirm, fixture } = await render([DONE], { confirmed: false });

    clear!.click();
    await vi.waitFor(() => expect(confirm).toHaveBeenCalled());
    await fixture.whenStable();

    backend.expectNone('/api/v1/tasks/clear-completed');
    expect(fixture.componentInstance.changes).toBe(0);
  });
});
