/// <reference lib="webworker" />

// Browsers slow down the timers of hidden tabs to one per minute. Workers keep
// their pace, so the alert arrives on time even with another tab in front.
let alarm: ReturnType<typeof setTimeout> | undefined;

addEventListener('message', ({ data }: MessageEvent<number | null>) => {
  clearTimeout(alarm);
  if (data !== null) alarm = setTimeout(() => postMessage('ring'), Math.max(0, data - Date.now()));
});
