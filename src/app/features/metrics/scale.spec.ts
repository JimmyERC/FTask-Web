import { minuteTicks } from './scale';

describe('minuteTicks', () => {
  it('covers the maximum with at most five round marks', () => {
    for (const maximum of [0, 25, 75, 130, 700, 9000, 70_000]) {
      const ticks = minuteTicks(maximum);
      expect(ticks.length).toBeLessThanOrEqual(6);
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(maximum);
    }
    expect(minuteTicks(75)).toEqual([0, 30, 60, 90]);
  });
});
