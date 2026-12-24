import type { PomodoroPlan } from '@lib/estimate';
import type { Task } from '@features/projects/projects.types';

export interface PomodoroSettings extends PomodoroPlan {
  autoCompleteTasks: boolean;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  updatedAt: string;
}

export type SettingsChanges = Partial<Omit<PomodoroSettings, 'updatedAt'>>;

export type Phase = 'focus' | 'short' | 'long';

/** The part of a task the timer needs, small enough to live in localStorage. */
export type FocusTask = Pick<
  Task,
  'id' | 'projectId' | 'name' | 'estimatedPomodoros' | 'completedPomodoros'
>;

export interface SessionReport {
  taskId: string;
  startedAt: string;
  endedAt: string;
  status: 'COMPLETED' | 'INTERRUPTED';
}

export interface SessionResult {
  task: Pick<Task, 'id' | 'status' | 'estimatedPomodoros' | 'completedPomodoros'>;
}

export const DEFAULT_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  autoCompleteTasks: false,
  autoStartBreaks: false,
  autoStartFocus: false,
  updatedAt: '',
};

export const PHASE_LABEL: Readonly<Record<Phase, string>> = {
  focus: 'Enfoque',
  short: 'Descanso',
  long: 'Descanso largo',
};
