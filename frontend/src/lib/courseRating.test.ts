import { describe, expect, it } from 'vitest';

import { fillDays, ratingText, starsOf } from './courseRating';

describe('the rating of a course', () => {
  it('stands at five stars without a figure until a member rates it', () => {
    expect(starsOf({ average: null, count: 0 })).toBe(5);
    expect(ratingText({ average: null, count: 0 })).toBe('Nouveau');
  });

  it('is the members’ own from the first rating', () => {
    expect(starsOf({ average: 3.5, count: 2 })).toBe(3.5);
    expect(ratingText({ average: 3.5, count: 2 })).toBe('3,5 (2 avis)');
    expect(ratingText({ average: 4, count: 1 })).toBe('4 (1 avis)');
  });
});

describe('fillDays', () => {
  it('gives every day up to today, zero where nobody came', () => {
    expect(fillDays([{ date: '2026-12-30', people: 4 }], new Date(2027, 0, 1), 3)).toEqual([
      { date: '2026-12-30', people: 4 }, { date: '2026-12-31', people: 0 }, { date: '2027-01-01', people: 0 },
    ]);
  });
});
