import { describe, expect, it } from 'vitest';

import {
  validateText,
  validateNumber,
  validateChoice,
} from '@domain/shared/validation';

describe('Text validation', () => {
  const constraints = {
    field: 'name',
    minLength: 1,
    maxLength: 10,
  };

  it('accepts valid text', () => {
    expect(validateText('Example', constraints)).toEqual({
      ok: true,
      value: 'Example',
    });
  });

  it('trims surrounding whitespace', () => {
    expect(validateText('  Example  ', constraints)).toEqual({
      ok: true,
      value: 'Example',
    });
  });

  it('preserves whitespace when requested', () => {
    expect(
      validateText(' Example ', {
        ...constraints,
        trim: false,
      }),
    ).toEqual({
      ok: true,
      value: ' Example ',
    });
  });

  it.each([null, undefined, 123, {}, [], true])(
    'rejects non-string input: %s',
    (value) => {
      expect(validateText(value, constraints).ok).toBe(false);
    },
  );

  it('rejects empty required text', () => {
    expect(validateText('', constraints).ok).toBe(false);
  });

  it('rejects whitespace-only required text', () => {
    expect(validateText('   ', constraints).ok).toBe(false);
  });

  it('rejects text exceeding the maximum length', () => {
    expect(validateText('12345678901', constraints).ok).toBe(false);
  });

  it('accepts the minimum length boundary', () => {
    expect(validateText('A', constraints).ok).toBe(true);
  });

  it('accepts the maximum length boundary', () => {
    expect(validateText('1234567890', constraints).ok).toBe(true);
  });

  it('supports Unicode text', () => {
    expect(validateText('Østenstad', constraints).ok).toBe(true);
  });

  it('accepts empty optional text', () => {
    expect(validateText('', { field: 'notes' })).toEqual({
      ok: true,
      value: '',
    });
  });

  it('rejects contradictory constraints', () => {
    expect(
      validateText('Example', {
        field: 'name',
        minLength: 10,
        maxLength: 1,
      }),
    ).toMatchObject({
      ok: false,
      error: {
        code: 'INVARIANT_VIOLATION',
      },
    });
  });

  it('rejects negative length constraints', () => {
    expect(
      validateText('Example', {
        field: 'name',
        minLength: -1,
      }).ok,
    ).toBe(false);
  });
});

describe('Numeric validation', () => {
  const constraints = {
    field: 'value',
    min: 1,
    max: 10,
    integer: true,
  };

  it('accepts valid integers', () => {
    expect(validateNumber(5, constraints)).toEqual({
      ok: true,
      value: 5,
    });
  });

  it.each([
    null,
    undefined,
    '5',
    true,
    {},
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ])('rejects invalid numeric input: %s', (value) => {
    expect(validateNumber(value, constraints).ok).toBe(false);
  });

  it('rejects fractional integer input', () => {
    expect(validateNumber(5.5, constraints).ok).toBe(false);
  });

  it('rejects values below the minimum', () => {
    expect(validateNumber(0, constraints).ok).toBe(false);
  });

  it('rejects values above the maximum', () => {
    expect(validateNumber(11, constraints).ok).toBe(false);
  });

  it('accepts the minimum boundary', () => {
    expect(validateNumber(1, constraints).ok).toBe(true);
  });

  it('accepts the maximum boundary', () => {
    expect(validateNumber(10, constraints).ok).toBe(true);
  });

  it('supports decimal numbers', () => {
    expect(
      validateNumber(1.5, {
        field: 'value',
      }).ok,
    ).toBe(true);
  });

  it('supports negative numbers without a minimum', () => {
    expect(
      validateNumber(-5, {
        field: 'value',
      }).ok,
    ).toBe(true);
  });

  it('rejects unsafe integers', () => {
    expect(
      validateNumber(Number.MAX_SAFE_INTEGER + 1, {
        field: 'value',
        integer: true,
      }).ok,
    ).toBe(false);
  });

  it('rejects contradictory numeric constraints', () => {
    expect(
      validateNumber(5, {
        field: 'value',
        min: 10,
        max: 1,
      }),
    ).toMatchObject({
      ok: false,
      error: {
        code: 'INVARIANT_VIOLATION',
      },
    });
  });

  it('rejects non-finite numeric constraints', () => {
    expect(
      validateNumber(5, {
        field: 'value',
        min: Number.NaN,
      }).ok,
    ).toBe(false);
  });
});

describe('Choice validation', () => {
  const choices = ['first', 'second', 'third'] as const;

  it('accepts supported choices', () => {
    expect(validateChoice('second', choices, 'choice')).toEqual({
      ok: true,
      value: 'second',
    });
  });

  it('rejects unsupported choices', () => {
    expect(validateChoice('fourth', choices, 'choice').ok).toBe(false);
  });

  it('rejects non-string choices', () => {
    expect(validateChoice(1, choices, 'choice').ok).toBe(false);
  });

  it('preserves case sensitivity', () => {
    expect(validateChoice('FIRST', choices, 'choice').ok).toBe(false);
  });

  it('rejects input when no choices are available', () => {
    expect(validateChoice('first', [], 'choice').ok).toBe(false);
  });
});
