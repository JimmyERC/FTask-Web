import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Task } from '@features/projects/projects.types';
import type { PlanItem, PlanKind, ProjectConversion, TaskConversion } from './plans.types';

const BASE: Readonly<Record<PlanKind, string>> = {
  week: '/api/v1/week/items',
  goal: '/api/v1/goal-items',
};

/** Turns weekly to-dos and goals into tasks or projects; both work the same way. */
@Service()
export class ConversionApi {
  private readonly http = inject(HttpClient);

  toTask(kind: PlanKind, id: string, conversion: TaskConversion): Promise<unknown> {
    return firstValueFrom(this.http.post(`${BASE[kind]}/${id}/convert-to-task`, conversion));
  }

  toProject(kind: PlanKind, id: string, conversion: ProjectConversion): Promise<unknown> {
    return firstValueFrom(this.http.post(`${BASE[kind]}/${id}/convert-to-project`, conversion));
  }

  /** The project where the converted item now lives, or null when its task has none. */
  async projectOf({
    projectId,
    taskId,
  }: Pick<PlanItem, 'projectId' | 'taskId'>): Promise<string | null> {
    if (projectId) return projectId;
    const task = await firstValueFrom(this.http.get<Task>(`/api/v1/tasks/${taskId}`));
    return task.projectId;
  }
}
