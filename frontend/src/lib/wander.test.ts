import { describe, expect, it } from 'vitest';

import { stepFrom } from './wander';

describe('stepFrom', () => {
  it('comes in from the left', () => {
    expect(stepFrom(-0.15, 1000, 0.9, 0)).toMatchObject({ facing: 1, walking: true });
  });

  it('never leaves the track, wherever it starts', () => {
    for (let x = 0; x <= 1; x += 0.05) {
      for (const draw of [0, 0.3, 0.7, 0.99]) {
        const { x: target } = stepFrom(x, 1000, draw, 1 - draw);
        expect(target).toBeGreaterThanOrEqual(0);
        expect(target).toBeLessThanOrEqual(1);
      }
    }
  });

  it('turns back at the end of the track', () => {
    expect(stepFrom(0.99, 1000, 0, 0.5).facing).toBe(-1);
  });
});
