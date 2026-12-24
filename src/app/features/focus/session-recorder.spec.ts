import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { SessionReport } from './focus.types';
import { SessionRecorder } from './session-recorder';

const report = (taskId: string): SessionReport => ({
  taskId,
  startedAt: '2026-12-23T10:00:00.000Z',
  endedAt: '2026-12-23T10:25:00.000Z',
  status: 'COMPLETED',
});
const url = (taskId: string) => `/api/v1/tasks/${taskId}/sessions`;

describe('SessionRecorder', () => {
  let recorder: SessionRecorder;
  let backend: HttpTestingController;
  const next = (taskId: string) => vi.waitFor(() => backend.expectOne(url(taskId)));

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    recorder = TestBed.inject(SessionRecorder);
    backend = TestBed.inject(HttpTestingController);
  });

  it('keeps the session when the API does not answer and sends it later', async () => {
    const first = recorder.record(report('a'));
    (await next('a')).flush(null, { status: 503, statusText: 'Unavailable' });
    await first;
    expect(recorder.pending()).toBe(1);

    const retry = recorder.flush();
    (await next('a')).flush({});
    await retry;
    expect(recorder.pending()).toBe(0);
  });

  it('drops the session of a deleted task so the next ones can go', async () => {
    const both = Promise.all([recorder.record(report('gone')), recorder.record(report('b'))]);
    (await next('gone')).flush(null, { status: 404, statusText: 'Not Found' });
    (await next('b')).flush({});
    await both;
    expect(recorder.pending()).toBe(0);
  });
});
