import { describe, expect, it } from 'vitest';
import type { ExamBlock, ExamStep } from '@/services/types';
import { outlineOf } from './exam';

const block = (type: ExamBlock['type'], points: number, pasteBlocked = false): ExamBlock => ({
  id: type, type, prompt: '', points, options: [], correct: [], answerKey: '', language: '', files: [], pasteBlocked,
});

describe('outlineOf', () => {
  it('tells each step its points, its questions and whether pasting is blocked', () => {
    const steps: ExamStep[] = [
      { title: 'Explorer', minimumPoints: 5, blocks: [block('TEXT', 0), block('QUIZ', 10), block('SHORT', 5)] },
      { title: 'Rédiger', minimumPoints: 0, blocks: [block('WRITTEN', 20, true)] },
    ];

    expect(outlineOf(steps)).toEqual([
      { title: 'Explorer', points: 15, minimumPoints: 5, questions: 2, typed: false },
      { title: 'Rédiger', points: 20, minimumPoints: 0, questions: 1, typed: true },
    ]);
  });
});
