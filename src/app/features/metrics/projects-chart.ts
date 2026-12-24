import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Project } from '@features/projects/projects.types';
import { plural } from '@lib/text';

/** Done Pomodoros over the estimate of each project, all on the same scale. */
@Component({
  selector: 'ft-projects-chart',
  imports: [RouterLink],
  template: `
    <ul class="grid gap-4">
      @for (row of rows(); track row.id) {
        <li>
          <a
            [routerLink]="['/proyectos', row.id]"
            class="group focus-visible:outline-ring block rounded-md focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <span class="flex items-baseline justify-between gap-4 text-sm">
              <span class="truncate font-medium underline-offset-4 group-hover:underline">{{
                row.name
              }}</span>
              <span class="text-muted-foreground tabular shrink-0">{{ row.text }}</span>
            </span>
            <span class="relative mt-1.5 block h-3" aria-hidden="true">
              <span
                class="bg-chart-4 absolute inset-y-0 left-0 rounded-r-[4px]"
                [style.width.%]="row.estimated"
              ></span>
              <span
                class="bg-chart-1 absolute inset-y-0 left-0 rounded-r-[4px] transition-[width] duration-700 ease-(--ease-out-quint)"
                [style.width.%]="row.completed"
              ></span>
            </span>
          </a>
        </li>
      }
    </ul>
    <p class="text-muted-foreground mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
      <span class="inline-flex items-center gap-2">
        <span class="bg-chart-1 size-2.5 rounded-[3px]" aria-hidden="true"></span> Hechos
      </span>
      <span class="inline-flex items-center gap-2">
        <span class="bg-chart-4 size-2.5 rounded-[3px]" aria-hidden="true"></span> Estimados
      </span>
    </p>
  `,
})
export class ProjectsChart {
  readonly projects = input.required<readonly Project[]>();
  protected readonly rows = computed(() => {
    const top = Math.max(
      1,
      ...this.projects().map((p) => Math.max(p.estimatedPomodoros, p.completedPomodoros)),
    );
    return this.projects().map((project) => ({
      id: project.id,
      name: project.name,
      text: `${project.completedPomodoros} de ${plural(project.estimatedPomodoros, 'Pomodoro', 'Pomodoros')}`,
      completed: (project.completedPomodoros / top) * 100,
      estimated: (project.estimatedPomodoros / top) * 100,
    }));
  });
}
