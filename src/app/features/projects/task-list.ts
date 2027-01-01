import { CdkDrag, type CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import type { HttpResourceRef } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { form, FormField, FormRoot, max, maxLength, min, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDown,
  lucideArrowUp,
  lucideBrushCleaning,
  lucideEllipsis,
  lucideGripVertical,
  lucideLayers,
  lucidePencil,
  lucidePlay,
  lucidePlus,
  lucideTrash2,
} from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';
import { HlmCheckbox } from '@ui/checkbox';
import { HlmDropdownMenuImports } from '@ui/dropdown-menu';
import { HlmInput } from '@ui/input';
import { HlmSkeleton } from '@ui/skeleton';
import { Dialogs } from '@components/dialogs';
import { EmptyState } from '@components/empty-state';
import { LoadError } from '@components/load-error';
import { PomodoroCount } from '@components/pomodoro-count';
import { FocusTimer } from '@features/focus/focus-timer';
import { attempt, notifySuccess } from '@lib/feedback';
import { FormError } from '@lib/forms/form-error';
import { onSubmit } from '@lib/forms/submit-errors';
import { plural } from '@lib/text';
import { ProjectsApi } from './projects-api';
import type { Task } from './projects.types';
import { TaskDialog, type TaskDialogContext } from './task-dialog';
import { isOpen, moveTask, openFirst } from './task-order';
import { TemplatesDialog, type TemplatesDialogContext } from './templates-dialog';

const NEW_TASK = { name: '', estimatedPomodoros: 1 };

/** Adds, orders and completes the tasks of a project, or those without one. */
@Component({
  selector: 'ft-task-list',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    FormField,
    FormRoot,
    NgIcon,
    HlmButton,
    HlmCheckbox,
    HlmDropdownMenuImports,
    HlmInput,
    HlmSkeleton,
    EmptyState,
    FormError,
    LoadError,
    PomodoroCount,
  ],
  providers: [
    provideIcons({
      lucideArrowDown,
      lucideArrowUp,
      lucideBrushCleaning,
      lucideEllipsis,
      lucideGripVertical,
      lucideLayers,
      lucidePencil,
      lucidePlay,
      lucidePlus,
      lucideTrash2,
    }),
  ],
  host: { class: 'block' },
  templateUrl: './task-list.html',
})
export class TaskList {
  readonly tasks = input.required<HttpResourceRef<Task[]>>();
  /** Where new tasks go; null for none. */
  readonly projectId = input.required<string | null>();
  readonly emptyHeading = input.required<string>();
  readonly emptyDescription = input('');
  /** Something changed that may affect the project and its estimate. */
  readonly changed = output();

  private readonly api = inject(ProjectsApi);
  private readonly dialogs = inject(Dialogs);
  private readonly router = inject(Router);
  private readonly timer = inject(FocusTimer);

  protected readonly plural = plural;
  protected readonly isOpen = isOpen;
  protected readonly sorted = computed(() =>
    openFirst(this.tasks().hasValue() ? this.tasks().value() : []),
  );
  protected readonly openCount = computed(() => this.sorted().filter(isOpen).length);

  protected readonly doneCount = computed(() => this.sorted().length - this.openCount());

  private readonly newTask = signal({ ...NEW_TASK });
  protected readonly form = form(
    this.newTask,
    (path) => {
      required(path.name, { message: 'Escribe el nombre de la tarea.' });
      maxLength(path.name, 200, { message: 'Usa 200 caracteres o menos.' });
      required(path.estimatedPomodoros, { message: 'Escribe cuántos Pomodoros estimas.' });
      min(path.estimatedPomodoros, 1, { message: 'Estima entre 1 y 100 Pomodoros.' });
      max(path.estimatedPomodoros, 100, { message: 'Estima entre 1 y 100 Pomodoros.' });
    },
    {
      submission: {
        action: onSubmit(async (): Promise<void> => {
          await this.api.createTask(this.projectId(), { ...this.newTask(), description: '' });
          this.form().reset({ ...NEW_TASK });
          notifySuccess('Tarea añadida.');
          this.reload();
        }),
      },
    },
  );
  protected readonly formMessage = computed(() => {
    const { name, estimatedPomodoros } = this.form;
    const failed = [name(), estimatedPomodoros()].find(
      (field) => field.touched() && field.invalid(),
    );
    return failed?.errors()[0]?.message;
  });

  /** Leaving the field empty is not a mistake: nobody has to add another task. */
  protected leaveName(): void {
    if (!this.form.name().value()) this.form().reset();
  }

  /** Dropped below a completed task, it goes after the last open one. */
  protected drop({ item, previousIndex, currentIndex }: CdkDragDrop<unknown>): void {
    if (currentIndex !== previousIndex) void this.move(item.data as Task, currentIndex);
  }

  /** Shown at once, so the row stays where it was dropped while the API answers. */
  protected async move(task: Task, index: number): Promise<void> {
    const tasks = moveTask(this.tasks().value(), task, index);
    this.tasks().set(tasks);
    await attempt(() => this.api.moveTask(task.id, tasks.indexOf(task)));
    this.tasks().reload();
  }

  protected focusOn(task: Task): void {
    this.timer.chooseTask(task);
    void this.router.navigate(['/enfoque']);
  }

  protected async toggle(task: Task): Promise<void> {
    const done = !isOpen(task);
    // Shown at once; the reload brings what the API decided for the task and its project.
    this.tasks().update((tasks) =>
      tasks.map((item) =>
        item.id === task.id ? { ...item, status: done ? 'PENDING' : 'COMPLETED' } : item,
      ),
    );
    await attempt(
      () => (done ? this.api.reopen('task', task.id) : this.api.complete('task', task.id)),
      done ? 'Tarea reabierta.' : 'Tarea completada.',
    );
    this.reload();
  }

  protected async openTemplates(): Promise<void> {
    const added = await this.dialogs.open<boolean, TemplatesDialogContext>(TemplatesDialog, {
      projectId: this.projectId(),
      tasks: this.sorted(),
    });
    if (added) this.reload();
  }

  protected async edit(task: Task): Promise<void> {
    const saved = await this.dialogs.open<Task, TaskDialogContext>(TaskDialog, { task });
    if (!saved) return;
    this.timer.refreshTask(saved);
    this.reload();
  }

  protected async remove(task: Task): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      title: 'Eliminar tarea',
      description: `«${task.name}» se eliminará para siempre. Su tiempo sigue contando en tus métricas.`,
      confirmLabel: 'Eliminar tarea',
      destructive: true,
    });
    if (!confirmed) return;
    if (await attempt(() => this.api.remove('task', task.id), 'Tarea eliminada.')) {
      if (this.timer.task()?.id === task.id) this.timer.chooseTask(null);
      this.reload();
    }
  }

  protected async clearCompleted(): Promise<void> {
    const count = this.doneCount();
    const confirmed = await this.dialogs.confirm({
      title: 'Limpiar terminadas',
      description: `${count === 1 ? 'La tarea terminada saldrá' : `Las ${count} tareas terminadas saldrán`} de la lista para siempre. Tus métricas no cambian.`,
      confirmLabel: 'Limpiar terminadas',
    });
    if (!confirmed) return;
    if (
      await attempt(() => this.api.clearCompleted(this.projectId()), 'Tareas terminadas limpiadas.')
    ) {
      const current = this.timer.task()?.id;
      if (this.sorted().some((task) => task.id === current && !isOpen(task))) {
        this.timer.chooseTask(null);
      }
      this.reload();
    }
  }

  private reload(): void {
    this.tasks().reload();
    this.changed.emit();
  }
}
