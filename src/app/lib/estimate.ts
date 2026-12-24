export interface PomodoroPlan {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
}

export interface Estimate {
  shortBreaks: number;
  longBreaks: number;
  focusTotal: number;
  shortTotal: number;
  longTotal: number;
  totalMinutes: number;
}

/** Same formula as `GET /metrics/estimation`: breaks go between Pomodoros, never after the last. */
export function estimate(pomodoros: number, plan: PomodoroPlan): Estimate {
  const breaks = Math.max(0, pomodoros - 1);
  const longBreaks = Math.floor(breaks / plan.longBreakInterval);
  const shortBreaks = breaks - longBreaks;
  const focusTotal = pomodoros * plan.focusMinutes;
  const shortTotal = shortBreaks * plan.shortBreakMinutes;
  const longTotal = longBreaks * plan.longBreakMinutes;
  return {
    shortBreaks,
    longBreaks,
    focusTotal,
    shortTotal,
    longTotal,
    totalMinutes: focusTotal + shortTotal + longTotal,
  };
}
