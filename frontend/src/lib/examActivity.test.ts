import { describe, expect, it } from 'vitest';

import { examAlerts, examFigures } from '@/lib/examActivity';
import type { ExamActivity } from '@/services/types';

const quiet: ExamActivity = { waiting: 0, open: 0, sitting: 0, toGrade: 0, passed: 0, failed: 0, variants: 0, freeVariants: 0 };

describe('examAlerts', () => {
  it('has nothing to say about a quiet exam', () => {
    expect(examAlerts(quiet, true)).toEqual([]);
  });

  it('puts the copies to grade first, then those waiting for a variant', () => {
    expect(examAlerts({ ...quiet, toGrade: 3, waiting: 1 }, true)).toEqual(['3 copies à corriger', '1 personne attend une variante']);
  });

  it('warns when the variants run low or out, only for an exam that is published and has some', () => {
    expect(examAlerts({ ...quiet, variants: 12, freeVariants: 2 }, true)).toEqual(['il ne reste que 2 variantes libres']);
    expect(examAlerts({ ...quiet, variants: 12, freeVariants: 0 }, true)).toEqual(['plus aucune variante libre']);
    expect(examAlerts({ ...quiet, variants: 12, freeVariants: 0 }, false)).toEqual([]);
    expect(examAlerts({ ...quiet, variants: 0 }, true)).toEqual([]);
  });
});

describe('examFigures', () => {
  it('leaves out what is zero', () => {
    expect(examFigures(quiet)).toBe('');
    expect(examFigures({ ...quiet, sitting: 1, passed: 3, failed: 2, variants: 12, freeVariants: 7 }))
      .toBe('1 épreuve en cours · 3 réussis sur 5 · 7 variantes libres sur 12');
  });
});
