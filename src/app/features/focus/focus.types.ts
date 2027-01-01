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

/** What a Pomodoro that starts now is in the cycle, as the API decides it. */
export interface PomodoroCycle {
  /** From 1 to `interval`. */
  round: number;
  interval: number;
  /** The break that follows that Pomodoro. */
  nextBreak: 'SHORT' | 'LONG';
  /** Away for longer, the cycle starts again. */
  idleLimitMinutes: number;
}

export interface CompletedPomodoro {
  /** When it really started: the pauses are not taken out. */
  startedAt: string;
  endedAt: string;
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
