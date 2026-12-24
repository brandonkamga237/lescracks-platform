import { describe, expect, it } from 'vitest';

import { resolveTheme } from './theme';

describe('resolveTheme', () => {
  it('keeps the back office dark', () => {
    expect(resolveTheme('light', true, '/admin/examens/1')).toBe('dark');
  });

  it('keeps the seasonal page at night', () => {
    expect(resolveTheme('light', true, '/surprise')).toBe('dark');
  });

  it('lets the exam preview follow the reader, as a candidate screen', () => {
    expect(resolveTheme('light', false, '/admin/examens/12/apercu')).toBe('light');
    expect(resolveTheme('system', true, '/admin/examens/12/apercu')).toBe('light');
    expect(resolveTheme('dark', true, '/admin/examens/12/apercu')).toBe('dark');
  });
});
