import { computed, DestroyRef, effect, inject, Service, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { fromEvent, interval, NEVER, switchMap } from 'rxjs';
import { formatClock } from '@lib/dates';
import { notifyWarning } from '@lib/feedback';
import { exclusively } from '@lib/locks';
import { isRecord, readStored, writeStored } from '@lib/storage';
import { CycleStore } from './cycle-store';
import { FocusAlerts } from './focus-alerts';
import type { FocusTask, Phase } from './focus.types';
import { SessionRecorder } from './session-recorder';
import { SettingsStore } from './settings-store';

const KEY = 'ftask.user.timer';
/** An interrupted session shorter than this is a wrong click, not work. */
const MIN_INTERRUPTED_MS = 60_000;
/** Longer than this after the end, the user was away: the next phase does not start alone. */
const AWAY_MS = 60_000;

interface TimerState {
  /** Changes with every session, so two tabs never finish the same one. */
  id: string;
  phase: Phase;
  status: 'idle' | 'running' | 'paused';
  /** Total length, fixed when the session starts. */
  duration: number;
  /** Epoch ms, only while running: the clock is the truth, not the number of ticks. */
  endsAt: number;
  /** What was left when it was paused. */
  left: number;
  /** When the session started, before any pause. */
  startedAt: number;
  /** When the last pause began. */
  pausedAt: number;
  task: FocusTask | null;
}

const isTimerState = (value: unknown): value is TimerState =>
  isRecord(value) &&
  typeof value['id'] === 'string' &&
  ['focus', 'short', 'long'].includes(value['phase'] as string) &&
  ['idle', 'running', 'paused'].includes(value['status'] as string) &&
  typeof value['duration'] === 'number' &&
  typeof value['endsAt'] === 'number' &&
  typeof value['left'] === 'number';

const initialState = (): TimerState => ({
  id: crypto.randomUUID(),
  phase: 'focus',
  status: 'idle',
  duration: 0,
  endsAt: 0,
  left: 0,
  startedAt: 0,
  pausedAt: 0,
  task: null,
});

/** One stored by an older version lacks the newest fields. */
const readState = (): TimerState => ({ ...initialState(), ...readStored(KEY, isTimerState) });

/** The Pomodoro timer. It lives as long as the app, so it keeps going on every page. */
@Service()
export class FocusTimer {
  private readonly store = inject(SettingsStore);
  private readonly recorder = inject(SessionRecorder);
  private readonly alerts = inject(FocusAlerts);
  private readonly cycleStore = inject(CycleStore);

  private readonly state = signal<TimerState>(readState());
  private readonly now = signal(Date.now());

  readonly phase = computed(() => this.state().phase);
  readonly status = computed(() => this.state().status);
  readonly task = computed(() => this.state().task);
  readonly duration = computed(() => {
    const { status, duration, phase } = this.state();
    return status === 'idle' ? this.lengthOf(phase) : duration;
  });
  readonly remaining = computed(() => {
    const { status, endsAt, left } = this.state();
    if (status === 'running') return Math.max(0, endsAt - this.now());
    return status === 'paused' ? left : this.duration();
  });
  readonly clock = computed(() => formatClock(this.remaining()));
  /** From 1 (just started) to 0 (finished). */
  readonly ratio = computed(() => (this.duration() ? this.remaining() / this.duration() : 0));
  /** Which of the sessions before the long break comes now, as the API says. */
  readonly cycle = this.cycleStore.cycle;

  constructor() {
    const alarm =
      typeof Worker === 'undefined'
        ? null
        : new Worker(new URL('./alarm.worker', import.meta.url), { type: 'module' });
    alarm?.addEventListener('message', () => this.tick());
    inject(DestroyRef).onDestroy(() => alarm?.terminate());

    effect(() => {
      const { status, endsAt } = this.state();
      alarm?.postMessage(status === 'running' ? endsAt : null);
    });

    toObservable(this.status)
      .pipe(
        switchMap((status) => (status === 'running' ? interval(250) : NEVER)),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.tick());

    // The timer is the same in every tab.
    fromEvent<StorageEvent>(window, 'storage')
      .pipe(takeUntilDestroyed())
      .subscribe(({ key }) => {
        if (key === KEY) this.state.set(readState());
      });

    fromEvent(window, 'online')
      .pipe(takeUntilDestroyed())
      .subscribe(() => void this.syncCycle());

    effect(() => {
      const result = this.recorder.recorded();
      if (result) untracked(() => this.refreshTask(result.task));
    });

    void this.recorder.flush();
  }

  toggle(): void {
    if (this.status() === 'running') this.pause();
    else this.start();
  }

  start(): void {
    this.alerts.unlock();
    this.now.set(Date.now());
    this.discardIfAbandoned();
    if (this.phase() === 'focus' && this.status() === 'idle') void this.cycleStore.refresh();
    this.patch((state) => {
      const fresh = state.status === 'idle';
      const duration = fresh ? this.lengthOf(state.phase) : state.duration;
      return {
        id: fresh ? crypto.randomUUID() : state.id,
        status: 'running',
        duration,
        startedAt: fresh ? Date.now() : state.startedAt,
        endsAt: Date.now() + (fresh ? duration : state.left),
      };
    });
  }

  pause(): void {
    this.patch((state) => ({
      status: 'paused',
      left: Math.max(0, state.endsAt - Date.now()),
      pausedAt: Date.now(),
    }));
  }

  /** A Pomodoro under way keeps the place it had when it started. */
  syncCycle(): Promise<void> {
    const underWay = this.phase() === 'focus' && this.status() !== 'idle';
    return underWay ? this.cycleStore.flush() : this.cycleStore.refresh();
  }

  resetCycle(): Promise<void> {
    return this.cycleStore.reset();
  }

  /** Leaves the current session and goes to the next one. */
  skip(): void {
    this.interrupt();
    this.goTo(this.phase() === 'focus' ? 'short' : 'focus');
  }

  /** Stops and puts the clock back at the start of the same phase. */
  reset(): void {
    this.interrupt();
    this.goTo(this.phase());
  }

  choosePhase(phase: Phase): void {
    if (phase === this.phase()) return;
    this.interrupt();
    this.goTo(phase);
  }

  chooseTask(task: FocusTask | null): void {
    this.patch(() => ({ task: task && pickTask(task) }));
  }

  /** The API's version of the task: another page or another device may have changed it. */
  refreshTask(updated: Pick<FocusTask, 'id'> & Partial<FocusTask>): void {
    this.patch(({ task }) =>
      task?.id === updated.id ? { task: pickTask({ ...task, ...updated }) } : {},
    );
  }

  private tick(): void {
    this.now.set(Date.now());
    const { status, endsAt, id } = this.state();
    if (status === 'running' && endsAt <= Date.now()) void this.finish(id);
  }

  private finishing = '';

  private async finish(id: string): Promise<void> {
    if (this.finishing === id) return;
    this.finishing = id;
    await exclusively('ftask.timer', async () => {
      // Another tab may have finished it while this one waited.
      const stored = readStored(KEY, isTimerState);
      if (stored && stored.id !== id) {
        this.state.set(stored);
        return;
      }
      const { phase, endsAt, duration, task, startedAt } = this.state();
      const settings = this.store.settings();
      const wasFocus = phase === 'focus';
      const next: Phase = !wasFocus
        ? 'focus'
        : this.cycle().nextBreak === 'LONG'
          ? 'long'
          : 'short';

      this.goTo(next);
      if (wasFocus) {
        void this.cycleStore.complete({
          startedAt: new Date(startedAt || endsAt - duration).toISOString(),
          endedAt: new Date(endsAt).toISOString(),
        });
        if (task) this.report(task, endsAt - duration, endsAt, 'COMPLETED');
      }
      this.alerts.phaseEnded(next, task?.name);

      const present = Date.now() - endsAt < AWAY_MS;
      if (present && (wasFocus ? settings.autoStartBreaks : settings.autoStartFocus)) this.start();
    });
  }

  /** Paused for longer than the cycle allows, the Pomodoro does not count: a new one starts. */
  private discardIfAbandoned(): void {
    const { phase, status, pausedAt } = this.state();
    if (phase !== 'focus' || status !== 'paused' || !pausedAt) return;
    const { idleLimitMinutes } = this.cycle();
    if (Date.now() - pausedAt <= idleLimitMinutes * 60_000) return;
    this.reset();
    notifyWarning(
      `La pausa pasó de ${idleLimitMinutes} minutos: ese Pomodoro no cuenta y empieza uno nuevo.`,
    );
  }

  /** What was worked so far still counts as time, though not as a Pomodoro. */
  private interrupt(): void {
    const { phase, status, duration, task, pausedAt } = this.state();
    if (phase !== 'focus' || status === 'idle' || !task) return;
    this.now.set(Date.now());
    const worked = duration - this.remaining();
    if (worked < MIN_INTERRUPTED_MS) return;
    // The pauses are left out: the session lasts what was worked until it stopped.
    const end = (status === 'paused' && pausedAt) || Date.now();
    this.report(task, end - worked, end, 'INTERRUPTED');
  }

  private report(
    task: FocusTask,
    startedAt: number,
    endedAt: number,
    status: 'COMPLETED' | 'INTERRUPTED',
  ): void {
    void this.recorder.record({
      taskId: task.id,
      startedAt: new Date(startedAt).toISOString(),
      endedAt: new Date(endedAt).toISOString(),
      status,
    });
  }

  private goTo(phase: Phase): void {
    this.patch(() => ({
      id: crypto.randomUUID(),
      phase,
      status: 'idle',
      duration: 0,
      left: 0,
      startedAt: 0,
      pausedAt: 0,
    }));
  }

  private lengthOf(phase: Phase): number {
    const settings = this.store.settings();
    const minutes = {
      focus: settings.focusMinutes,
      short: settings.shortBreakMinutes,
      long: settings.longBreakMinutes,
    }[phase];
    return minutes * 60_000;
  }

  private patch(change: (state: TimerState) => Partial<TimerState>): void {
    this.state.update((state) => ({ ...state, ...change(state) }));
    writeStored(KEY, this.state());
  }
}

const pickTask = ({
  id,
  projectId,
  name,
  estimatedPomodoros,
  completedPomodoros,
}: FocusTask): FocusTask => ({ id, projectId, name, estimatedPomodoros, completedPomodoros });
