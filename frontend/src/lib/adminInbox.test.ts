import { describe, expect, it } from 'vitest';

import { examsWaiting, inboxLines } from '@/lib/adminInbox';
import type { Dashboard, ExamActivity, ExamSummary } from '@/services/types';

const idle: ExamActivity = { waiting: 0, open: 0, sitting: 0, toGrade: 0, passed: 0, failed: 0, variants: 0, freeVariants: 0 };
const exam = (id: number, activity: Partial<ExamActivity>, rest: Partial<ExamSummary> = {}): ExamSummary => ({
  id, slug: `examen-${id}`, title: `Examen ${id}`, publishedNumber: 1, hasDraft: false, updatedAt: '2026-12-24T10:00:00Z', retired: false, activity: { ...idle, ...activity }, ...rest,
});
const quiet = { staleDrafts: 0, unconfirmedAccounts: 0, upcomingEvents: 1 } as Dashboard;

describe('what waits for the team', () => {
  it('is empty when nothing does', () => {
    expect(inboxLines([exam(1, { variants: 12, freeVariants: 9 })], 0, quiet)).toEqual([]);
  });

  it('puts the people who wait before everything else', () => {
    const lines = inboxLines([exam(1, { waiting: 1 }), exam(2, { toGrade: 3 })], 2, { ...quiet, unconfirmedAccounts: 8 });

    expect(lines.map((line) => line.key)).toEqual(['grade-2', 'waiting-1', 'comments', 'accounts']);
    expect(lines[0]).toMatchObject({ text: '3 copies à corriger', to: '/admin/examens/2/copies', urgent: true });
    expect(lines[3].urgent).toBe(false);
  });

  it('says nothing of the variants of an exam that is offline', () => {
    expect(inboxLines([exam(1, { variants: 3, freeVariants: 0 }, { retired: true })], 0, null)).toEqual([]);
    expect(inboxLines([exam(1, { variants: 3, freeVariants: 1 })], 0, null)[0].text).toBe('Plus que 1 variante libre');
  });

  it('counts the copies and the candidates of every exam', () => {
    expect(examsWaiting([exam(1, { toGrade: 2, waiting: 1 }), exam(2, { toGrade: 4 })])).toBe(7);
  });
});
