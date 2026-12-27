import { describe, expect, it } from 'vitest';

import { articlesFor, firstSteps } from '@/lib/dashboard';
import type { ArticleSummary, CourseCardItem } from '@/services/types';

const course = (slug: string, done: number | null) => ({ slug, title: slug, done, lessons: 5 }) as CourseCardItem;
const article = (id: number, categoryId: number) => ({ id, categoryId }) as ArticleSummary;
const arrival = { interests: [], courses: [course('git', 0)], read: 0, article: { title: 'HTTP', to: '/blog/http' }, courseTo: (slug: string) => `/cours/${slug}` };

describe('firstSteps', () => {
  it('starts with nothing ticked, each step naming what to open', () => {
    const steps = firstSteps(arrival);
    expect(steps.map((step) => [step.key, step.done])).toEqual([['themes', false], ['lesson', false], ['article', false]]);
    expect(steps[1]).toMatchObject({ detail: 'git', to: '/cours/git' });
  });

  it('ticks what the member did', () => {
    const steps = firstSteps({ ...arrival, interests: [3], read: 2, courses: [course('git', 0), course('solid', 1)] });
    expect(steps.every((step) => step.done)).toBe(true);
  });

  it('leaves out a lesson or an article when there is none to offer', () => {
    expect(firstSteps({ ...arrival, courses: [], article: undefined }).map((step) => step.key)).toEqual(['themes']);
  });
});

describe('articlesFor', () => {
  it('puts the themes of the member first and keeps the order otherwise', () => {
    const newest = [article(1, 10), article(2, 20), article(3, 10), article(4, 20)];
    expect(articlesFor(newest, [20], 3).map((item) => item.id)).toEqual([2, 4, 1]);
    expect(articlesFor(newest, [], 2).map((item) => item.id)).toEqual([1, 2]);
  });
});
