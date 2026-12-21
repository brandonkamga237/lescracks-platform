import { describe, expect, it } from 'vitest';
import { formatMinutes, plural } from './courseTime';

describe('formatMinutes', () => {
  it('says minutes under an hour, then hours and padded minutes', () => {
    expect(formatMinutes(1)).toBe('1 min');
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(60)).toBe('1 h');
    expect(formatMinutes(65)).toBe('1 h 05');
    expect(formatMinutes(135)).toBe('2 h 15');
  });
});

describe('plural', () => {
  it('keeps the singular for one and for none', () => {
    expect(plural(0, 'leçon')).toBe('0 leçon');
    expect(plural(1, 'leçon')).toBe('1 leçon');
    expect(plural(9, 'leçon')).toBe('9 leçons');
    expect(plural(2, 'cheval', 'chevaux')).toBe('2 chevaux');
  });
});
