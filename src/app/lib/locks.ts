let queue: Promise<unknown> = Promise.resolve();

/**
 * Runs `work` in one tab at a time. The refresh token and the finished sessions
 * need it: using either of them twice is an error for the API.
 */
export function exclusively<T>(name: string, work: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(name, work) as Promise<T>;
  }
  const run = queue.then(work, work);
  queue = run.catch(() => undefined);
  return run;
}
