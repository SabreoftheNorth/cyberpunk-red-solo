import { describe, expect, it } from 'vitest';

import { isJsonValue, isJsonObject } from '@application/events/event-data';

describe('JSON-compatible event data', () => {
  it.each([null, true, false, 0, 10.5, 'Example', [], {}])(
    'accepts valid JSON value: %s',
    (value) => {
      expect(isJsonValue(value)).toBe(true);
    },
  );

  it.each([
    undefined,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    1n,
    Symbol('example'),
    () => undefined,
    new Date(0),
    new Map(),
    new Set(),
  ])('rejects invalid JSON value: %s', (value) => {
    expect(isJsonValue(value)).toBe(false);
  });

  it('accepts nested JSON data', () => {
    expect(
      isJsonValue({
        name: 'Example',
        values: [1, true, null, { nested: 'value' }],
      }),
    ).toBe(true);
  });

  it('rejects invalid nested values', () => {
    expect(
      isJsonValue({
        nested: {
          value: undefined,
        },
      }),
    ).toBe(false);
  });

  it('rejects circular objects', () => {
    const value: Record<string, unknown> = {};

    value.self = value;

    expect(isJsonValue(value)).toBe(false);
  });

  it('rejects circular arrays', () => {
    const value: unknown[] = [];

    value.push(value);

    expect(isJsonValue(value)).toBe(false);
  });

  it('accepts repeated non-circular references', () => {
    const shared = { value: 10 };

    expect(
      isJsonValue({
        first: shared,
        second: shared,
      }),
    ).toBe(true);
  });

  it('rejects sparse arrays', () => {
    const values = new Array<unknown>(3);

    expect(isJsonValue(values)).toBe(false);
  });

  it('rejects symbol-keyed objects', () => {
    expect(
      isJsonValue({
        [Symbol('key')]: 'value',
      }),
    ).toBe(false);
  });

  it('rejects class instances', () => {
    class Example {
      readonly value = 10;
    }

    expect(isJsonValue(new Example())).toBe(false);
  });

  it('recognizes JSON objects', () => {
    expect(isJsonObject({ value: 10 })).toBe(true);
  });

  it.each([null, [], 'example', 10, undefined])(
    'rejects non-object payload: %s',
    (value) => {
      expect(isJsonObject(value)).toBe(false);
    },
  );
});
