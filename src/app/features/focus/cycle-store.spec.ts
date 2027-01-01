import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CycleStore } from './cycle-store';
import type { PomodoroCycle } from './focus.types';

const URL = '/api/v1/pomodoro/cycle';
const POMODORO = { startedAt: '2026-12-23T10:00:00.000Z', endedAt: '2026-12-23T10:25:00.000Z' };
const answer = (round: number): PomodoroCycle => ({
  round,
  interval: 4,
  nextBreak: round === 4 ? 'LONG' : 'SHORT',
  idleLimitMinutes: 30,
});

describe('CycleStore', () => {
  let store: CycleStore;
  let backend: HttpTestingController;
  const next = (url: string) => vi.waitFor(() => backend.expectOne(url));

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(CycleStore);
    backend = TestBed.inject(HttpTestingController);
  });
  afterEach(() => backend.verify());

  it('starts at the first Pomodoro and then shows what the API says', async () => {
    expect(store.cycle().round).toBe(1);
    const done = store.refresh();
    (await next(URL)).flush(answer(4));
    await done;
    expect(store.cycle()).toEqual(answer(4));
  });

  it('keeps a completed Pomodoro without connection and sends it before asking again', async () => {
    const first = store.complete(POMODORO);
    (await next(`${URL}/completed`)).flush(null, { status: 503, statusText: 'Unavailable' });
    await first;
    expect(store.cycle().round).toBe(1);

    const retry = store.refresh();
    const request = await next(`${URL}/completed`);
    expect(request.request.body).toEqual(POMODORO);
    request.flush(answer(2));
    (await next(URL)).flush(answer(2));
    await retry;
    expect(store.cycle().round).toBe(2);
  });

  it('resets the cycle and nothing else', async () => {
    const done = store.reset();
    (await next(`${URL}/reset`)).flush(answer(1));
    await done;
    expect(store.cycle().round).toBe(1);
  });

  it('says when the reset failed', async () => {
    const done = store.reset();
    (await next(`${URL}/reset`)).flush(null, { status: 503, statusText: 'Unavailable' });
    await expect(done).rejects.toBeDefined();
  });
});
