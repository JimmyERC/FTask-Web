/** What a weekly to-do and a goal of the year have in common. */
export interface PlanItem {
  id: string;
  title: string;
  /** Calendar day, `yyyy-MM-dd`. */
  date: string | null;
  position: number;
  done: boolean;
  doneAt: string | null;
  createdAt: string;
  /** Set when it was converted: from then on it follows that project or task. */
  projectId: string | null;
  taskId: string | null;
}

export type PlanKind = 'week' | 'goal';

export interface TaskConversion {
  /** Null for a task without a project. */
  projectId: string | null;
  estimatedPomodoros: number;
}

export interface ProjectConversion {
  name: string;
  tasks: { name: string; estimatedPomodoros: number }[];
}

export const isLinked = (item: Pick<PlanItem, 'projectId' | 'taskId'>): boolean =>
  !!item.projectId || !!item.taskId;
