import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { toast } from '@spartan-ng/brain/sonner';
import { CycleStore } from './cycle-store';
import { FocusAlerts } from './focus-alerts';
import { FocusTimer } from './focus-timer';
import { DEFAULT_SETTINGS, type FocusTask, type PomodoroCycle } from './focus.types';
import { SessionRecorder } from './session-recorder';
import { SettingsStore } from './settings-store';

const MINUTE = 60_000;
const CYCLE: PomodoroCycle = { round: 1, interval: 4, nextBreak: 'SHORT', idleLimitMinutes: 30 };
const TASK: FocusTask = {
  id: 't1',
  projectId: 'p1',
  name: 'Escribir',
  estimatedPomodoros: 4,
  completedPomodoros: 0,
};

describe('FocusTimer', () => {
  const settings = signal(DEFAULT_SETTINGS);
  const recorder = { record: vi.fn(), flush: vi.fn(), recorded: signal(null) };
  const alerts = { unlock: vi.fn(), phaseEnded: vi.fn() };
  const cycle = signal(CYCLE);
  const cycleStore = {
    cycle,
    complete: vi.fn(),
    refresh: vi.fn(),
    flush: vi.fn(),
    reset: vi.fn(),
  };
  let timer: FocusTimer;

  const pass = async (ms: number) => {
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(ms);
  };

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-23T10:00:00Z') });
    vi.clearAllMocks();
    localStorage.clear();
    settings.set(DEFAULT_SETTINGS);
    cycle.set(CYCLE);
    TestBed.configureTestingModule({
      providers: [
        { provide: SettingsStore, useValue: { settings } },
        { provide: SessionRecorder, useValue: recorder },
        { provide: FocusAlerts, useValue: alerts },
        { provide: CycleStore, useValue: cycleStore },
      ],
    });
    timer = TestBed.inject(FocusTimer);
  });

  afterEach(() => vi.useRealTimers());

  it('records a finished Pomodoro and moves to the break', async () => {
    timer.chooseTask(TASK);
    timer.start();
    await pass(25 * MINUTE + 300);
    expect(recorder.record).toHaveBeenCalledExactlyOnceWith({
      taskId: 't1',
      startedAt: '2026-12-23T10:00:00.000Z',
      endedAt: '2026-12-23T10:25:00.000Z',
      status: 'COMPLETED',
    });
    expect([timer.phase(), timer.status()]).toEqual(['short', 'idle']);
    expect(alerts.phaseEnded).toHaveBeenCalledWith('short', 'Escribir');
  });

  it('works without a task: nothing is recorded, but it counts for the cycle', async () => {
    timer.start();
    await pass(25 * MINUTE + 300);
    expect(timer.phase()).toBe('short');
    expect(recorder.record).not.toHaveBeenCalled();
    expect(cycleStore.complete).toHaveBeenCalledExactlyOnceWith({
      startedAt: '2026-12-23T10:00:00.000Z',
      endedAt: '2026-12-23T10:25:00.000Z',
    });
  });

  it('takes the break the API chose', async () => {
    cycle.set({ ...CYCLE, round: 4, nextBreak: 'LONG' });
    timer.start();
    await pass(25 * MINUTE + 300);
    expect(timer.phase()).toBe('long');
  });

  it('asks for the cycle when a Pomodoro starts, not when it goes on or in a break', async () => {
    timer.start();
    await pass(MINUTE);
    timer.pause();
    timer.start();
    expect(cycleStore.refresh).toHaveBeenCalledOnce();
    timer.skip();
    timer.start();
    expect(timer.phase()).toBe('short');
    expect(cycleStore.refresh).toHaveBeenCalledOnce();
  });

  it('keeps the place of a Pomodoro under way', async () => {
    timer.start();
    cycleStore.refresh.mockClear();
    await timer.syncCycle();
    expect(cycleStore.flush).toHaveBeenCalledOnce();
    expect(cycleStore.refresh).not.toHaveBeenCalled();
  });

  it('tells the cycle when it really started, with the pauses', async () => {
    timer.chooseTask(TASK);
    timer.start();
    await pass(10 * MINUTE);
    timer.pause();
    await pass(20 * MINUTE);
    timer.start();
    await pass(15 * MINUTE + 300);
    expect(cycleStore.complete).toHaveBeenCalledExactlyOnceWith({
      startedAt: '2026-12-23T10:00:00.000Z',
      endedAt: '2026-12-23T10:45:00.000Z',
    });
    expect(recorder.record.mock.calls[0][0].startedAt).toBe('2026-12-23T10:20:00.000Z');
  });

  it('goes on after a pause as long as the limit', async () => {
    timer.start();
    await pass(10 * MINUTE);
    timer.pause();
    await pass(30 * MINUTE);
    timer.start();
    expect(timer.remaining()).toBe(15 * MINUTE);
  });

  it('discards a Pomodoro paused for longer than the limit and starts another', async () => {
    const warning = vi.spyOn(toast, 'warning');
    cycle.set({ ...CYCLE, idleLimitMinutes: 40 });
    timer.chooseTask(TASK);
    timer.start();
    await pass(10 * MINUTE);
    timer.pause();
    await pass(40 * MINUTE + 1);
    cycleStore.refresh.mockClear();
    timer.start();

    expect([timer.status(), timer.remaining()]).toEqual(['running', 25 * MINUTE]);
    expect(cycleStore.refresh).toHaveBeenCalledOnce();
    expect(cycleStore.complete).not.toHaveBeenCalled();
    // What was worked stays as interrupted time, when it happened.
    expect(recorder.record).toHaveBeenCalledExactlyOnceWith({
      taskId: 't1',
      startedAt: '2026-12-23T10:00:00.000Z',
      endedAt: '2026-12-23T10:10:00.000Z',
      status: 'INTERRUPTED',
    });
    expect(warning).toHaveBeenCalledOnce();
  });

  it('does not limit the pause of a break', async () => {
    timer.choosePhase('short');
    timer.start();
    await pass(MINUTE);
    timer.pause();
    await pass(120 * MINUTE);
    timer.start();
    expect(timer.remaining()).toBe(4 * MINUTE);
  });

  it('starts the break alone when the user asked for it', async () => {
    settings.set({ ...DEFAULT_SETTINGS, autoStartBreaks: true });
    timer.start();
    await pass(25 * MINUTE + 300);
    expect([timer.phase(), timer.status()]).toEqual(['short', 'running']);
  });

  it('leaves the pauses out of an interrupted session', async () => {
    timer.chooseTask(TASK);
    timer.start();
    await pass(10 * MINUTE);
    timer.pause();
    await pass(30 * MINUTE);
    timer.reset();
    const [{ startedAt, endedAt, status }] = recorder.record.mock.calls[0];
    expect(status).toBe('INTERRUPTED');
    expect(Date.parse(endedAt) - Date.parse(startedAt)).toBe(10 * MINUTE);
  });

  it('takes the new name of its task without stopping', async () => {
    timer.chooseTask(TASK);
    timer.start();
    await pass(MINUTE);
    timer.refreshTask({ ...TASK, name: 'Corregir', estimatedPomodoros: 2 });
    timer.refreshTask({ ...TASK, id: 'other', name: 'Otra' });
    expect(timer.task()).toEqual({ ...TASK, name: 'Corregir', estimatedPomodoros: 2 });
    expect(timer.status()).toBe('running');
  });

  it('ignores a session cut before its first minute', async () => {
    timer.chooseTask(TASK);
    timer.start();
    await pass(30_000);
    timer.skip();
    expect(recorder.record).not.toHaveBeenCalled();
  });

  it('keeps the length it started with when the settings change', async () => {
    timer.start();
    await pass(MINUTE);
    settings.set({ ...DEFAULT_SETTINGS, focusMinutes: 50 });
    expect(timer.duration()).toBe(25 * MINUTE);
    timer.reset();
    expect(timer.duration()).toBe(50 * MINUTE);
  });
});
