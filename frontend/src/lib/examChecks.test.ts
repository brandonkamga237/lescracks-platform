import { describe, expect, it } from 'vitest';

import { newBlock } from '@/lib/exam';
import { blockProblem, durationText, needsVariants, questionsProblem, rulesProblem, stepProblem } from '@/lib/examChecks';
import type { ExamBlock, ExamStep } from '@/services/types';

const quiz: ExamBlock = { ...newBlock('QUIZ'), prompt: 'Que fait git stash ?', points: 5, options: ['A', 'B'], correct: [1] };
const step = (blocks: ExamBlock[], rest: Partial<ExamStep> = {}): ExamStep => ({ title: 'Réparer', minimumPoints: 0, blocks, ...rest });

describe('blockProblem', () => {
  it('accepts a complete question and a plain instruction without points', () => {
    expect(blockProblem(quiz)).toBeNull();
    expect(blockProblem({ ...newBlock('TEXT'), prompt: 'Lis la consigne.' })).toBeNull();
  });

  it('names what is missing', () => {
    expect(blockProblem({ ...quiz, prompt: ' ' })).toBe('Énoncé vide');
    expect(blockProblem({ ...quiz, points: 0 })).toBe('Sans points');
    expect(blockProblem({ ...quiz, correct: [] })).toBe('Bonne réponse à indiquer');
    expect(blockProblem({ ...quiz, options: ['A', ''] })).toBe('Proposition vide');
    expect(blockProblem({ ...newBlock('SHORT'), prompt: 'Quel commit ?', points: 5 })).toBe('Clé de réponse à donner');
  });
});

describe('questionsProblem', () => {
  it('points at the first step that is not ready', () => {
    expect(questionsProblem([])).toBe('Aucune étape');
    expect(questionsProblem([step([quiz]), step([])])).toBe('Étape 2 : vide');
    expect(questionsProblem([step([quiz])])).toBeNull();
  });

  it('refuses a minimum above the points of the step', () => {
    expect(stepProblem(step([quiz], { minimumPoints: 6 }))).toBe('Minimum trop haut');
  });
});

describe('the rest', () => {
  it('keeps the distinction between the pass mark and 100 %', () => {
    const rules = { durationMinutes: 180, passPercent: 70, distinctionPercent: 85, resultDelayDays: 7 };
    expect(rulesProblem(rules)).toBeNull();
    expect(rulesProblem({ ...rules, distinctionPercent: 60 })).toBe('Distinction entre le seuil et 100 %');
  });

  it('knows when each candidate needs their own variant', () => {
    expect(needsVariants([step([quiz])])).toBe(false);
    expect(needsVariants([step([newBlock('FILE')])])).toBe(true);
  });

  it('writes durations as they are said', () => {
    expect([45, 180, 90].map(durationText)).toEqual(['45 min', '3 h', '1 h 30']);
  });
});
