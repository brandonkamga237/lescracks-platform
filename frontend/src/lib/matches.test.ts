import { expect, it } from 'vitest';

import { matches } from '@/lib/matches';

it('finds words in any order, without minding accents or case', () => {
  expect(matches('', 'Git')).toBe(true);
  expect(matches('metre developpe', 'Développer un mètre à la fois')).toBe(true);
  expect(matches('git docker', 'Git : le sauvetage', null)).toBe(false);
});
