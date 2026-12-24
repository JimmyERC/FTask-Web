export type WorkStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

/** What projects and tasks have in common. */
interface Work {
  id: string;
  name: string;
  description: string | null;
  status: WorkStatus;
  estimatedPomodoros: number;
  completedPomodoros: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export type Project = Work;

export interface Task extends Work {
  projectId: string;
}

export interface ProjectInput {
  name: string;
  description: string;
}

export interface TaskInput extends ProjectInput {
  estimatedPomodoros: number;
}

export const STATUS_LABEL: Readonly<Record<WorkStatus, string>> = {
  PENDING: 'Pendiente',
  IN_PROGRESS: 'En curso',
  COMPLETED: 'Completado',
};

export const TASK_STATUS_LABEL: Readonly<Record<WorkStatus, string>> = {
  ...STATUS_LABEL,
  COMPLETED: 'Completada',
};
