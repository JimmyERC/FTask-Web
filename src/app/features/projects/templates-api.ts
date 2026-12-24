import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom, type Observable } from 'rxjs';
import type { Task } from './projects.types';
import type { TaskTemplate, TemplateInput } from './templates.types';

const TEMPLATES = '/api/v1/task-templates';

export const templatesResource = () =>
  httpResource<TaskTemplate[]>(() => TEMPLATES, { defaultValue: [] });

@Service()
export class TemplatesApi {
  private readonly http = inject(HttpClient);

  create(input: TemplateInput): Promise<TaskTemplate> {
    return this.once(this.http.post<TaskTemplate>(TEMPLATES, input));
  }

  update(id: string, input: TemplateInput): Promise<TaskTemplate> {
    return this.once(this.http.patch<TaskTemplate>(`${TEMPLATES}/${id}`, input));
  }

  remove(id: string): Promise<unknown> {
    return this.once(this.http.delete(`${TEMPLATES}/${id}`));
  }

  /** Creates its tasks in the project; with null, without a project. */
  apply(id: string, projectId: string | null): Promise<Task[]> {
    return this.once(this.http.post<Task[]>(`${TEMPLATES}/${id}/apply`, { projectId }));
  }

  private once<T>(request: Observable<T>): Promise<T> {
    return firstValueFrom(request);
  }
}
