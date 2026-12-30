import { describe, expect, it } from 'vitest';

import { classNames } from '@presentation/utils/class-names';

describe('classNames', () => {
  it('combines class names', () => {
    expect(classNames('first', 'second')).toBe('first second');
  });

  it('ignores false values', () => {
    expect(classNames('first', false, 'second')).toBe('first second');
  });

  it('ignores null and undefined', () => {
    expect(classNames(null, 'first', undefined)).toBe('first');
  });

  it('ignores empty strings', () => {
    expect(classNames('', 'first', '   ')).toBe('first');
  });

  it('trims surrounding whitespace', () => {
    expect(classNames(' first ', ' second ')).toBe('first second');
  });

  it('supports conditional classes', () => {
    const enabled = true;

    expect(classNames('base', enabled && 'enabled')).toBe('base enabled');
  });

  it('returns an empty string without values', () => {
    expect(classNames()).toBe('');
  });
});
