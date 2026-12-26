import { type CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { httpResource, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import type { Task } from '@features/projects/projects.types';
import { TaskPicker } from './task-picker';

const task = (id: string, position: number, changes: Partial<Task> = {}) =>
  ({
    id,
    position,
    name: `Tarea ${id}`,
    projectId: 'p1',
    status: 'PENDING',
    estimatedPomodoros: 1,
    completedPomodoros: 0,
    ...changes,
  }) as Task;

@Component({
  imports: [TaskPicker],
  template: `<ft-task-picker [tasks]="tasks" [projects]="[]" (toggled)="complete($event)" />`,
})
class Host {
  readonly tasks = httpResource<Task[]>(() => '/api/v1/tasks', { defaultValue: [] });
  complete({ id }: Task) {
    this.tasks.update((tasks) =>
      tasks.map((item) => (item.id === id ? { ...item, status: 'COMPLETED' } : item)),
    );
  }
}

describe('TaskPicker', () => {
  async function render(tasks: Task[]) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(Host);
    const backend = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    backend.expectOne('/api/v1/tasks').flush(tasks);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const names = () =>
      Array.from(host.querySelectorAll('li [aria-pressed] > span:first-child'), (name) =>
        name.textContent.trim(),
      );
    return { host, names, backend, fixture };
  }

  it('keeps a task on screen after completing it, below the open ones', async () => {
    const { host, names, fixture } = await render([
      task('a', 0),
      task('b', 1),
      task('old', 2, { status: 'COMPLETED' }),
    ]);
    expect(names()).toEqual(['Tarea a', 'Tarea b']);

    host.querySelector<HTMLElement>('[aria-label="Completar Tarea a"]')!.click();
    await fixture.whenStable();
    expect(names()).toEqual(['Tarea b', 'Tarea a']);
  });

  it('moves a task inside its project, counting the completed ones', async () => {
    const moved = task('a', 0);
    const { host, names, backend, fixture } = await render([
      moved,
      task('done', 1, { status: 'COMPLETED' }),
      task('b', 2),
      task('other', 0, { projectId: null }),
    ]);
    // As if it was dragged below «b», the other open one.
    const list = fixture.debugElement.query(By.directive(CdkDropList)).injector.get(CdkDropList);
    list.dropped.emit({
      item: { data: moved },
      previousIndex: 0,
      currentIndex: 1,
    } as CdkDragDrop<unknown>);
    await Promise.resolve();
    fixture.detectChanges();

    const request = backend.expectOne('/api/v1/tasks/a');
    expect(request.request.body).toEqual({ position: 2 });
    expect(names()).toEqual(['Tarea b', 'Tarea a', 'Tarea other']);
    // Alone in its group, there is nowhere to move it.
    expect(host.querySelector('[aria-label="Mover Tarea other"]')!.classList).toContain(
      'invisible',
    );
  });
});
