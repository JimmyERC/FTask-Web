/**
 * Round marks for an axis of minutes, at most five steps. They follow the clock
 * (15, 30, 60…) because nobody reads 250 minutes.
 */
export function minuteTicks(maximum: number): number[] {
  const steps = [5, 10, 15, 30, 60, 120, 180, 240, 300, 600, 1200, 1800, 3000, 6000];
  const top = Math.max(maximum, 20);
  const step = steps.find((size) => top / size <= 4) ?? Math.ceil(top / 4 / 6000) * 6000;
  const count = Math.ceil(top / step);
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}
