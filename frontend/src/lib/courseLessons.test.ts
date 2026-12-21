import { describe, expect, it } from 'vitest';
import { kindLabel, moved } from './courseLessons';

describe('moved', () => {
  it('moves an item to its new place and keeps the others in order', () => {
    expect(moved(['a', 'b', 'c', 'd'], 1, 3)).toEqual(['a', 'c', 'd', 'b']);
    expect(moved(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
  });

  it('does not change the list for a move that leads nowhere, and never mutates it', () => {
    const items = ['a', 'b'];

    expect(moved(items, 0, 0)).toBe(items);
    expect(moved(items, 0, 2)).toBe(items);
    expect(moved(items, -1, 0)).toBe(items);
    expect(moved(items, 0, 1)).toEqual(['b', 'a']);
    expect(items).toEqual(['a', 'b']);
  });
});

describe('kindLabel', () => {
  it('names each type of lesson in French', () => {
    expect(kindLabel('READING')).toBe('Lecture');
    expect(kindLabel('VIDEO')).toBe('Vidéo');
    expect(kindLabel('EXERCISE')).toBe('Exercice');
  });
});
