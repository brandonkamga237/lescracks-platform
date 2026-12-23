import { describe, expect, it } from 'vitest';

import { participantsLabel } from '@/lib/participants';

describe('participantsLabel', () => {
  it('says nothing until someone sat the exam', () => {
    expect(participantsLabel(0)).toBeNull();
  });

  it('speaks of one person in the singular', () => {
    expect(participantsLabel(1)).toBe('Une personne l’a déjà passé');
  });

  it('counts several people', () => {
    expect(participantsLabel(12)).toBe('12 personnes l’ont déjà passé');
  });
});
