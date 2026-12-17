import { describe, expect, it } from 'vitest';
import type { ExamBlock } from '@/services/types';
import { durationLabel, formatRemaining, isAnswered, reminderPassed, shuffled } from './examSession';

const code: ExamBlock = {
  id: 'c', type: 'CODE', prompt: '', points: 1, options: [], correct: [], answerKey: '', language: 'Python',
  files: [{ name: 'main.py', content: 'pass' }], pasteBlocked: false,
};

describe('isAnswered', () => {
  it('counts blank text and empty choices as missing', () => {
    expect(isAnswered(code, '  ')).toBe(false);
    expect(isAnswered(code, [])).toBe(false);
    expect(isAnswered(code, undefined)).toBe(false);
  });

  it('counts a starter file left untouched as missing', () => {
    expect(isAnswered(code, { 'main.py': 'pass' })).toBe(false);
    expect(isAnswered(code, { 'main.py': 'print(1)' })).toBe(true);
  });
});

describe('reminderPassed', () => {
  it('speaks when a mark is crossed, and only then', () => {
    expect(reminderPassed(3601, 3600, 10800)).toBe(60);
    expect(reminderPassed(3600, 3599, 10800)).toBeNull();
  });

  it('keeps the nearest one when the clock jumps over several', () => {
    expect(reminderPassed(4000, 500, 10800)).toBe(10);
  });

  it('says nothing about a mark longer than the exam', () => {
    expect(reminderPassed(1801, 1800, 1800)).toBeNull();
  });
});

describe('formatRemaining', () => {
  it('shows hours only when there are some', () => {
    expect(formatRemaining(10800)).toBe('3:00:00');
    expect(formatRemaining(65)).toBe('01:05');
    expect(formatRemaining(-5)).toBe('00:00');
  });
});

describe('shuffled', () => {
  it('gives every position once, the same way each time, never already sorted', () => {
    for (const seed of ['a', 'b1x', 'block-42', 'zz']) {
      for (let count = 2; count < 8; count += 1) {
        const order = shuffled(count, seed);
        expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: count }, (_, i) => i));
        expect(order).toEqual(shuffled(count, seed));
        expect(order.some((value, index) => value !== index)).toBe(true);
      }
    }
  });
});

describe('durationLabel', () => {
  it('reads as a person would say it', () => {
    expect(durationLabel(45)).toBe('45 minutes');
    expect(durationLabel(180)).toBe('3 h');
    expect(durationLabel(65)).toBe('1 h 05');
  });
});
