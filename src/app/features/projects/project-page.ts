import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { form, FormField, FormRoot, max, maxLength, min, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideCheck,
  lucideEllipsis,
  lucidePencil,
  lucidePlay,
  lucidePlus,
  lucideRotateCcw,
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
import { PageHeader } from '@components/page-header';
import { PomodoroCount } from '@components/pomodoro-count';
import { FocusTimer } from '@features/focus/focus-timer';
import type { Estimation } from '@features/metrics/metrics.types';
import { formatInstant, formatMinutes } from '@lib/dates';
import { attempt } from '@lib/feedback';
import { FormError } from '@lib/forms/form-error';
import { onSubmit } from '@lib/forms/submit-errors';
import { plural } from '@lib/text';
import { ProjectDialog, type ProjectDialogContext } from './project-dialog';
import { projectResource, ProjectsApi, projectTasksResource } from './projects-api';
import type { Project, Task } from './projects.types';
import { StatusBadge } from './status-badge';
import { TaskDialog, type TaskDialogContext } from './task-dialog';

const NEW_TASK = { name: '', estimatedPomodoros: 1 };

@Component({
  selector: 'ft-project-page',
  imports: [
    FormField,
    FormRoot,
    RouterLink,
    NgIcon,
    HlmButton,
    HlmCheckbox,
    HlmDropdownMenuImports,
    HlmInput,
    HlmSkeleton,
    EmptyState,
    FormError,
    LoadError,
    PageHeader,
    PomodoroCount,
    StatusBadge,
  ],
  providers: [
    provideIcons({
      lucideArrowLeft,
      lucideCheck,
      lucideEllipsis,
      lucidePencil,
      lucidePlay,
      lucidePlus,
      lucideRotateCcw,
      lucideTrash2,
    }),
  ],
  templateUrl: './project-page.html',
})
export class ProjectPage {
  /** Route param. */
  readonly projectId = input.required<string>();

  private readonly api = inject(ProjectsApi);
  private readonly dialogs = inject(Dialogs);
  private readonly router = inject(Router);
  private readonly timer = inject(FocusTimer);

  protected readonly project = projectResource(this.projectId);
  protected readonly tasks = projectTasksResource(this.projectId);
  protected readonly estimation = httpResource<Estimation>(() => ({
    url: '/api/v1/metrics/estimation',
    params: { projectId: this.projectId() },
  }));

  protected readonly plural = plural;
  protected readonly finish = computed(() => {
    if (!this.estimation.hasValue()) return null;
    const { totalMinutes, finishAt, timezone } = this.estimation.value();
    if (!totalMinutes) return null;
    return {
      length: formatMinutes(totalMinutes),
      at: formatInstant(finishAt, timezone, {
        weekday: 'long',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  });
  /** Open tasks first, each group in the order they were created. */
  protected readonly sorted = computed(() => {
    const tasks = this.tasks.hasValue() ? this.tasks.value() : [];
    return tasks.toSorted(
      (a, b) => Number(a.status === 'COMPLETED') - Number(b.status === 'COMPLETED'),
    );
  });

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

  protected focusOn(task: Task): void {
    this.timer.chooseTask(task);
    void this.router.navigate(['/enfoque']);
  }

  protected async toggleTask(task: Task): Promise<void> {
    const done = task.status === 'COMPLETED';
    // Shown at once; the reload brings what the API decided for the task and its project.
    this.tasks.update((tasks) =>
      tasks.map((item) =>
        item.id === task.id ? { ...item, status: done ? 'PENDING' : 'COMPLETED' } : item,
      ),
    );
    await attempt(() =>
      done ? this.api.reopen('task', task.id) : this.api.complete('task', task.id),
    );
    this.reload();
  }

  protected async editTask(task?: Task): Promise<void> {
    const saved = await this.dialogs.open<Task, TaskDialogContext>(TaskDialog, {
      projectId: this.projectId(),
      task,
    });
    if (saved) this.reload();
  }

  protected async removeTask(task: Task): Promise<void> {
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

  protected async edit(project: Project): Promise<void> {
    const saved = await this.dialogs.open<Project, ProjectDialogContext>(ProjectDialog, {
      project,
    });
    if (saved) this.project.set(saved);
  }

  protected async complete(project: Project): Promise<void> {
    const open = this.sorted().filter(({ status }) => status !== 'COMPLETED').length;
    const confirmed =
      !open ||
      (await this.dialogs.confirm({
        title: 'Completar proyecto',
        description: `También se ${open === 1 ? 'completará la tarea pendiente' : `completarán las ${open} tareas pendientes`}. Si lo reabres, todo vuelve a como estaba.`,
        confirmLabel: 'Completar proyecto',
      }));
    if (!confirmed) return;
    await attempt(() => this.api.complete('project', project.id), 'Proyecto completado.');
    this.reload();
  }

  protected async reopen(project: Project): Promise<void> {
    await attempt(() => this.api.reopen('project', project.id), 'Proyecto reabierto.');
    this.reload();
  }

  protected async remove(project: Project): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      title: 'Eliminar proyecto',
      description: `«${project.name}» y todas sus tareas se eliminarán para siempre. Su tiempo sigue contando en tus métricas.`,
      confirmLabel: 'Eliminar proyecto',
      destructive: true,
    });
    if (!confirmed) return;
    if (await attempt(() => this.api.remove('project', project.id), 'Proyecto eliminado.')) {
      if (this.timer.task()?.projectId === project.id) this.timer.chooseTask(null);
      await this.router.navigate(['/proyectos']);
    }
  }

  protected reload(): void {
    this.project.reload();
    this.tasks.reload();
    this.estimation.reload();
  }
}
