import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom, type Observable } from 'rxjs';
import type { Project, ProjectInput, Task, TaskInput } from './projects.types';

const PROJECTS = '/api/v1/projects';
const TASKS = '/api/v1/tasks';

export const projectsResource = () => httpResource<Project[]>(() => PROJECTS, { defaultValue: [] });

export const projectResource = (id: () => string) =>
  httpResource<Project>(() => `${PROJECTS}/${id()}`);

export const projectTasksResource = (id: () => string) =>
  httpResource<Task[]>(() => `${PROJECTS}/${id()}/tasks`, { defaultValue: [] });

export const looseTasksResource = () =>
  httpResource<Task[]>(() => `${TASKS}?withoutProject=true`, { defaultValue: [] });

/** Also those cleared from the lists, so the charts do not lose them. */
export const allTasksResource = () =>
  httpResource<Task[]>(() => `${TASKS}?includeCleared=true`, { defaultValue: [] });

export const tasksResource = () => httpResource<Task[]>(() => TASKS, { defaultValue: [] });

type Work = 'project' | 'task';
const BASE: Readonly<Record<Work, string>> = { project: PROJECTS, task: TASKS };

@Service()
export class ProjectsApi {
  private readonly http = inject(HttpClient);

  createProject(input: ProjectInput): Promise<Project> {
    return this.once(this.http.post<Project>(PROJECTS, input));
  }

  updateProject(id: string, input: ProjectInput): Promise<Project> {
    return this.once(this.http.patch<Project>(`${PROJECTS}/${id}`, input));
  }

  /** Without a project, the task stands on its own. */
  createTask(projectId: string | null, input: TaskInput): Promise<Task> {
    const url = projectId ? `${PROJECTS}/${projectId}/tasks` : TASKS;
    return this.once(this.http.post<Task>(url, input));
  }

  updateTask(id: string, input: TaskInput): Promise<Task> {
    return this.once(this.http.patch<Task>(`${TASKS}/${id}`, input));
  }

  /** `position` counts every task of its project, completed or not. */
  moveTask(id: string, position: number): Promise<Task> {
    return this.once(this.http.patch<Task>(`${TASKS}/${id}`, { position }));
  }

  complete(kind: Work, id: string): Promise<unknown> {
    return this.once(this.http.post(`${BASE[kind]}/${id}/complete`, null));
  }

  reopen(kind: Work, id: string): Promise<unknown> {
    return this.once(this.http.post(`${BASE[kind]}/${id}/reopen`, null));
  }

  remove(kind: Work, id: string): Promise<unknown> {
    return this.once(this.http.delete(`${BASE[kind]}/${id}`));
  }

  /** Takes the completed tasks out of the lists; they still count for the metrics. */
  clearCompleted(projectId: string | null): Promise<unknown> {
    const url = projectId ? `${PROJECTS}/${projectId}/tasks` : TASKS;
    return this.once(this.http.post(`${url}/clear-completed`, null));
  }

  private once<T>(request: Observable<T>): Promise<T> {
    return firstValueFrom(request);
  }
}
