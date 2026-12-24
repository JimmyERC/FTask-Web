import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideCheck,
  lucideEllipsis,
  lucidePencil,
  lucideRotateCcw,
  lucideTrash2,
} from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';
import { HlmDropdownMenuImports } from '@ui/dropdown-menu';
import { HlmSkeleton } from '@ui/skeleton';
import { Dialogs } from '@components/dialogs';
import { LoadError } from '@components/load-error';
import { PageHeader } from '@components/page-header';
import { PomodoroCount } from '@components/pomodoro-count';
import { FocusTimer } from '@features/focus/focus-timer';
import type { Estimation } from '@features/metrics/metrics.types';
import { formatInstant, formatMinutes } from '@lib/dates';
import { attempt } from '@lib/feedback';
import { ProjectDialog, type ProjectDialogContext } from './project-dialog';
import { projectResource, ProjectsApi, projectTasksResource } from './projects-api';
import type { Project } from './projects.types';
import { StatusBadge } from './status-badge';
import { TaskList } from './task-list';
import { isOpen } from './task-order';

@Component({
  selector: 'ft-project-page',
  imports: [
    RouterLink,
    NgIcon,
    HlmButton,
    HlmDropdownMenuImports,
    HlmSkeleton,
    LoadError,
    PageHeader,
    PomodoroCount,
    StatusBadge,
    TaskList,
  ],
  providers: [
    provideIcons({
      lucideArrowLeft,
      lucideCheck,
      lucideEllipsis,
      lucidePencil,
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
  protected async edit(project: Project): Promise<void> {
    const saved = await this.dialogs.open<Project, ProjectDialogContext>(ProjectDialog, {
      project,
    });
    if (saved) this.project.set(saved);
  }

  protected async complete(project: Project): Promise<void> {
    const open = this.tasks.hasValue() ? this.tasks.value().filter(isOpen).length : 0;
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
    this.tasks.reload();
    this.reloadProject();
  }

  /** The tasks may change its status and its estimate. */
  protected reloadProject(): void {
    this.project.reload();
    this.estimation.reload();
  }
}
