import { expect, it } from 'vitest';

import { countryName } from '@/lib/phone';

it('names a country, and survives what is not one', () => {
  expect(countryName('CM')).toBe('Cameroun');
  expect(countryName('(direct)')).toBe('Pays inconnu');
  expect(countryName(undefined)).toBe('');
});
