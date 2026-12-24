import { describe, expect, it } from 'vitest';

import { isSnoozed, snoozeKey, snoozeUntil } from './snooze';

const NOW = Date.UTC(2026, 11, 24, 12);
const HOUR = 3600 * 1000;

describe('snooze', () => {
  it('hides an announcement for the days asked, then brings it back', () => {
    const until = snoozeUntil(NOW, 3);
    expect(isSnoozed(until, NOW)).toBe(true);
    expect(isSnoozed(until, NOW + 71 * HOUR)).toBe(true);
    expect(isSnoozed(until, NOW + 72 * HOUR)).toBe(false);
  });

  it('shows what was never closed, and what was stored badly', () => {
    expect(isSnoozed(null, NOW)).toBe(false);
    expect(isSnoozed('demain', NOW)).toBe(false);
  });

  it('keeps members apart on a shared computer', () => {
    expect(snoozeKey(1, 'review')).not.toBe(snoozeKey(2, 'review'));
  });
});
