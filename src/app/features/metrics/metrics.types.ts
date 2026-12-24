export type Period = 'TODAY' | 'WEEK' | 'MONTH' | 'YEAR';

export interface Metrics {
  period: Period;
  timezone: string;
  from: string;
  to: string;
  completedPomodoros: number;
  focusMinutes: number;
  focusSeconds: number;
  completedTasks: number;
  completedProjects: number;
  inProgressProjects: number;
}

export interface TimelinePoint extends Pick<
  Metrics,
  'completedPomodoros' | 'focusMinutes' | 'focusSeconds'
> {
  /** First day of the step, in the user's time zone. */
  date: string;
}

export interface Timeline extends Pick<Metrics, 'period' | 'timezone'> {
  granularity: 'DAY' | 'MONTH';
  points: TimelinePoint[];
}

export interface Estimation {
  pendingTasks: number;
  remainingPomodoros: number;
  shortBreaks: number;
  longBreaks: number;
  totalMinutes: number;
  timezone: string;
  finishAt: string;
}
