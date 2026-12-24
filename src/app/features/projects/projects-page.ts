import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';
import { HlmSkeleton } from '@ui/skeleton';
import { Dialogs } from '@components/dialogs';
import { EmptyState } from '@components/empty-state';
import { FilterTabs } from '@components/filter-tabs';
import { LoadError } from '@components/load-error';
import { PageHeader } from '@components/page-header';
import { PomodoroCount } from '@components/pomodoro-count';
import { ProjectDialog, type ProjectDialogContext } from './project-dialog';
import { projectsResource } from './projects-api';
import type { Project } from './projects.types';
import { StatusBadge } from './status-badge';

type Filter = 'open' | 'done';

@Component({
  selector: 'ft-projects-page',
  imports: [
    RouterLink,
    NgIcon,
    HlmButton,
    HlmSkeleton,
    EmptyState,
    FilterTabs,
    LoadError,
    PageHeader,
    PomodoroCount,
    StatusBadge,
  ],
  providers: [provideIcons({ lucidePlus })],
  template: `
    <ft-page-header
      heading="Proyectos"
      description="Cada proyecto suma los Pomodoros de sus tareas."
    >
      <button hlmBtn type="button" size="lg" (click)="create()">
        <ng-icon name="lucidePlus" /> Nuevo proyecto
      </button>
    </ft-page-header>

    @if (projects.error(); as error) {
      <ft-load-error class="mt-6" [error]="error" (retry)="projects.reload()" />
    } @else {
      <ft-filter-tabs
        class="mt-6"
        label="Proyectos por estado"
        [tabs]="tabs()"
        [(value)]="filter"
      />
      <ul class="mt-5 grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-4">
        @if (projects.status() === 'loading') {
          @for (card of [1, 2, 3]; track card) {
            <li><hlm-skeleton class="h-44 rounded-xl" /></li>
          }
        } @else {
          @for (project of visible(); track project.id) {
            <li animate.enter="row-enter">
              <a
                [routerLink]="project.id"
                class="bg-card shadow-card hover:shadow-float focus-visible:outline-ring flex h-full min-h-44 flex-col gap-2 rounded-xl p-5 transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 focus-visible:outline-3"
              >
                <ft-status-badge [status]="project.status" />
                <span class="line-clamp-2 text-lg leading-snug font-semibold break-words">
                  {{ project.name }}
                </span>
                @if (project.description) {
                  <span class="text-muted-foreground line-clamp-2 text-sm break-words">
                    {{ project.description }}
                  </span>
                }
                <ft-pomodoro-count
                  class="mt-auto pt-3"
                  [completed]="project.completedPomodoros"
                  [estimated]="project.estimatedPomodoros"
                />
              </a>
            </li>
          }
        }
      </ul>
      @if (projects.hasValue() && projects.status() !== 'loading' && !visible().length) {
        @if (filter() === 'open') {
          <ft-empty-state
            heading="No tienes proyectos abiertos"
            description="Crea uno, divídelo en tareas y estima cuántos Pomodoros te llevará cada una."
          >
            <button hlmBtn type="button" (click)="create()">Nuevo proyecto</button>
          </ft-empty-state>
        } @else {
          <ft-empty-state
            heading="Todavía no has completado ninguno"
            description="Los proyectos que completes se guardan aquí."
          />
        }
      }
    }
  `,
})
export class ProjectsPage {
  private readonly dialogs = inject(Dialogs);
  private readonly router = inject(Router);

  protected readonly projects = projectsResource();
  protected readonly filter = signal<Filter>('open');

  private readonly byFilter = computed(() => {
    const all = this.projects.hasValue() ? this.projects.value() : [];
    return {
      open: all.filter(({ status }) => status !== 'COMPLETED'),
      done: all.filter(({ status }) => status === 'COMPLETED'),
    };
  });
  protected readonly visible = computed(() => this.byFilter()[this.filter()]);
  protected readonly tabs = computed(() => [
    { value: 'open' as const, label: 'Abiertos', count: this.byFilter().open.length },
    { value: 'done' as const, label: 'Completados', count: this.byFilter().done.length },
  ]);

  protected async create(): Promise<void> {
    const project = await this.dialogs.open<Project, ProjectDialogContext>(ProjectDialog, {});
    if (project) await this.router.navigate(['/proyectos', project.id]);
  }
}
