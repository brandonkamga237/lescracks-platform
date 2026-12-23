import { describe, expect, it } from 'vitest';

import { spaceParent } from '@/lib/spaceParent';

describe('spaceParent', () => {
  it('leads a detail page back to its list', () => {
    expect(spaceParent('/blog/un-article')).toEqual({ to: '/blog', label: 'Blog' });
    expect(spaceParent('/rendez-vous/12')).toEqual({ to: '/rendez-vous', label: 'Rendez-vous' });
    expect(spaceParent('/examens/linux')).toEqual({ to: '/examens', label: 'Examens' });
  });

  it('leads a lesson back to its course', () => {
    expect(spaceParent('/cours/git/stash')).toEqual({ to: '/cours/git', label: 'Le cours' });
    expect(spaceParent('/cours/git')).toEqual({ to: '/cours', label: 'Cours' });
  });

  it('leads the account pages back to the profile', () => {
    expect(spaceParent('/profil/securite')).toEqual({ to: '/profil', label: 'Profil' });
  });

  it('has nothing for a tab itself', () => {
    expect(spaceParent('/')).toBeNull();
    expect(spaceParent('/blog')).toBeNull();
    expect(spaceParent('/profil')).toBeNull();
    expect(spaceParent('/a-propos')).toBeNull();
  });
});
