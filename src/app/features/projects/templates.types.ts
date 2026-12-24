import type { TaskInput } from './projects.types';

/** Tasks the user repeats, saved in order to add them again at once. */
export interface TaskTemplate {
  id: string;
  name: string;
  tasks: (Omit<TaskInput, 'description'> & { description: string | null })[];
  createdAt: string;
}

export interface TemplateInput {
  name: string;
  tasks: TaskInput[];
}
