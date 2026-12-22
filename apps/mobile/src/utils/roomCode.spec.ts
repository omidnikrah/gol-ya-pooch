import { describe, expect, it } from 'vitest';

import { isShortCode, normalizeCode } from './roomCode';

describe('normalizeCode', () => {
  it('reads Persian, Arabic and Latin digits', () => {
    expect(normalizeCode('۱۲۳۴۵۶')).toBe('123456');
    expect(normalizeCode('١٢٣٤٥٦')).toBe('123456');
    expect(normalizeCode(' 123-456 789')).toBe('123456');
    expect(normalizeCode('۰۱۲۳۴۵')).toBe('012345');
  });
});

describe('isShortCode', () => {
  it('rejects unfinished codes and long room ids', () => {
    expect(isShortCode('123456')).toBe(true);
    expect(isShortCode('012345')).toBe(true);
    expect(isShortCode('12345')).toBe(false);
    expect(isShortCode('f574545b-9c1e')).toBe(false);
  });
});
