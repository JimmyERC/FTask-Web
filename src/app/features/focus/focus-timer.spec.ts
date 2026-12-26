import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FocusAlerts } from './focus-alerts';
import { FocusTimer } from './focus-timer';
import { DEFAULT_SETTINGS, type FocusTask } from './focus.types';
import { SessionRecorder } from './session-recorder';
import { SettingsStore } from './settings-store';

const MINUTE = 60_000;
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
    TestBed.configureTestingModule({
      providers: [
        { provide: SettingsStore, useValue: { settings } },
        { provide: SessionRecorder, useValue: recorder },
        { provide: FocusAlerts, useValue: alerts },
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

  it('works without a task, but records nothing', async () => {
    timer.start();
    await pass(25 * MINUTE + 300);
    expect(timer.phase()).toBe('short');
    expect(recorder.record).not.toHaveBeenCalled();
  });

  it('takes the long break after the configured number of Pomodoros', async () => {
    settings.set({ ...DEFAULT_SETTINGS, longBreakInterval: 2 });
    timer.start();
    await pass(25 * MINUTE + 300);
    timer.skip();
    timer.start();
    await pass(25 * MINUTE + 300);
    expect(timer.phase()).toBe('long');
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
