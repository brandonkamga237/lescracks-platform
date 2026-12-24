import { describe, expect, it } from 'vitest';

import type { SurpriseItem } from '@/services/types';

import { fileSize, filterItems, shelvesOf, spokenTimeLeft, timeLeft, untilNextPhase, waitingLine, shelfPage } from './surprise';

const HOURS = { opensAt: '2026-12-24T23:00:00Z', closesAt: '2026-12-25T23:00:00Z' };

const item = (id: number, over: Partial<SurpriseItem> = {}): SurpriseItem => ({
  id, title: `Titre ${id}`, description: '', author: '', kind: 'BOOK', domain: 'Cloud', format: 'PDF', size: 10, cover: false, ...over,
});

describe('untilNextPhase', () => {
  it('counts to the opening, then to the closing, on the clock of the server', () => {
    expect(untilNextPhase({ phase: 'BEFORE', now: '2026-12-24T22:59:00Z', ...HOURS })).toBe(60_000);
    expect(untilNextPhase({ phase: 'OPEN', now: '2026-12-25T22:00:00Z', ...HOURS })).toBe(3_600_000);
    expect(untilNextPhase({ phase: 'AFTER', now: '2026-12-26T00:00:00Z', ...HOURS })).toBe(0);
  });
});

describe('timeLeft', () => {
  it('shows zero only once the time is up', () => {
    expect(timeLeft(1)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 1 });
    expect(timeLeft(0)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
    expect(timeLeft(-5000).seconds).toBe(0);
  });

  it('splits a long wait', () => {
    expect(timeLeft((86400 + 2 * 3600 + 3 * 60 + 4) * 1000)).toEqual({ days: 1, hours: 2, minutes: 3, seconds: 4 });
  });

  it('is said in plain words', () => {
    expect(spokenTimeLeft(3 * 3600_000 + 5 * 60_000)).toBe('3 h 05');
    expect(spokenTimeLeft(12 * 60_000)).toBe('12 min');
    expect(spokenTimeLeft(4000)).toBe('moins d’une minute');
  });
});

describe('waitingLine', () => {
  it('never says what is coming', () => {
    const lines = [0, 1, 2, 3, 4].map((turn) => waitingLine(9 * 3600_000, turn)).concat(waitingLine(1000, 0)).join(' ');
    expect(lines).not.toMatch(/livre|document|biblioth|télécharg|cadeau/i);
  });
});

describe('filterItems', () => {
  const items = [item(1, { title: 'Réseaux' }), item(2, { domain: 'IA', kind: 'GUIDE' }), item(3, { author: 'Ada' })];

  it('combines the domain, the type and the words', () => {
    expect(filterItems(items, { search: 'reseaux' }).map((found) => found.id)).toEqual([1]);
    expect(filterItems(items, { domain: 'IA', kind: 'GUIDE', search: '' }).map((found) => found.id)).toEqual([2]);
    expect(filterItems(items, { domain: 'IA', search: 'ada' })).toEqual([]);
  });

  it('makes one shelf per domain, in order', () => {
    expect(shelvesOf(items).map((shelf) => [shelf.domain, shelf.items.length])).toEqual([['Cloud', 2], ['IA', 1]]);
  });
});

describe('fileSize', () => {
  it('reads in the usual units', () => {
    expect(fileSize(300 * 1024)).toBe('300 Ko');
    expect(fileSize(2.5 * 1024 * 1024)).toBe('2,5 Mo');
    expect(fileSize(1.5 * 1024 ** 3)).toBe('1,5 Go');
  });
});

describe('shelfPage', () => {
  const height = ({ rows, card, gap }: ReturnType<typeof shelfPage>, caption: number) => rows * ((card * 4) / 3 + caption) + (rows - 1) * gap;

  it.each([[335, 340], [350, 520], [600, 180], [704, 700], [1184, 400], [1440, 760]])('never needs more room than %i × %i', (width, room) => {
    const page = shelfPage(width, room, 40);
    expect(height(page, width < 640 ? 58 : 70)).toBeLessThanOrEqual(room);
    expect(page.columns * page.card + (page.columns - 1) * page.gap).toBeLessThanOrEqual(width);
  });

  it('gives a small collection one row of large covers', () => {
    expect(shelfPage(1184, 760, 4).rows).toBe(1);
    expect(shelfPage(1184, 760, 40).rows).toBeGreaterThan(1);
  });
});
