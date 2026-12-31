import { TestBed } from '@angular/core/testing';
import { ApiWake } from './api-wake';

describe('ApiWake', () => {
  const ask = vi.fn<() => Promise<{ status: number }>>();
  let wake: ApiWake;

  beforeEach(() => {
    vi.useFakeTimers();
    ask.mockReset();
    vi.stubGlobal('fetch', ask);
    wake = TestBed.inject(ApiWake);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('asks once for all the requests and not again while the API is awake', async () => {
    ask.mockResolvedValue({ status: 401 });
    await Promise.all([wake.ready(), wake.ready()]);
    await wake.ready();
    expect(ask).toHaveBeenCalledTimes(1);

    vi.setSystemTime(Date.now() + 25 * 60_000);
    await wake.ready();
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it('keeps asking and says so while the API starts', async () => {
    ask.mockResolvedValueOnce({ status: 503 }).mockResolvedValueOnce({ status: 502 });
    ask.mockResolvedValue({ status: 401 });
    const ready = wake.ready();
    await vi.advanceTimersByTimeAsync(3_500);
    expect(wake.waking()).toBe(true);
    await vi.advanceTimersByTimeAsync(3_000);
    await ready;
    expect(ask).toHaveBeenCalledTimes(3);
    expect(wake.waking()).toBe(false);
  });

  it('says nothing when the API is only slow', async () => {
    ask.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ status: 401 }), 8_000)),
    );
    const ready = wake.ready();
    await vi.advanceTimersByTimeAsync(7_000);
    expect(wake.waking()).toBe(false);
    await vi.advanceTimersByTimeAsync(1_000);
    await ready;
  });

  it('lets the request go when there is no connection', async () => {
    ask.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(wake.ready()).resolves.toBeUndefined();
    expect(wake.waking()).toBe(false);
  });
});
