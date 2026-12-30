import { describe, expect, it, vi } from 'vitest';

import { SystemClock } from '@infrastructure/system/system-clock';

import { UuidGenerator } from '@infrastructure/system/uuid-generator';

import { CryptoRandomSource } from '@infrastructure/randomness/crypto-random-source';

import { isValidEntityId } from '@domain/shared/entity-id';

import { isValidTimestamp } from '@domain/shared/timestamp';

describe('System clock', () => {
  it('returns a valid UTC timestamp', () => {
    expect(isValidTimestamp(new SystemClock().now())).toBe(true);
  });

  it('uses the system time', () => {
    vi.spyOn(Date, 'now').mockReturnValue(0);

    expect(new SystemClock().now()).toBe('1970-01-01T00:00:00.000Z');
  });
});

describe('UUID generator', () => {
  it('generates valid identifiers', () => {
    const generator = new UuidGenerator();

    expect(isValidEntityId(generator.generate('campaign'))).toBe(true);
  });

  it('generates distinct identifiers', () => {
    const generator = new UuidGenerator();

    const values = Array.from({ length: 100 }, () =>
      generator.generate('mission'),
    );

    expect(new Set(values).size).toBe(100);
  });
});

describe('Crypto random source', () => {
  it.each([
    [1, 6],
    [1, 10],
    [1, 100],
    [-10, 10],
    [0, 4294967295],
  ])('generates integers within %s to %s', (min, max) => {
    const source = new CryptoRandomSource();

    for (let index = 0; index < 100; index++) {
      const value = source.nextInteger(min, max);

      expect(Number.isSafeInteger(value)).toBe(true);

      expect(value).toBeGreaterThanOrEqual(min);

      expect(value).toBeLessThanOrEqual(max);
    }
  });

  it('supports single-value ranges', () => {
    expect(new CryptoRandomSource().nextInteger(5, 5)).toBe(5);
  });

  it.each([
    [6, 1],
    [1.5, 6],
    [1, 6.5],
    [Number.NaN, 6],
    [1, Number.POSITIVE_INFINITY],
    [0, 4294967296],
  ])('rejects invalid ranges %s to %s', (min, max) => {
    expect(() => new CryptoRandomSource().nextInteger(min, max)).toThrow(
      RangeError,
    );
  });

  it('rejects biased samples before returning a value', () => {
    const values = [4294967295, 5];

    const spy = vi
      .spyOn(globalThis.crypto, 'getRandomValues')
      .mockImplementation((array) => {
        if (!(array instanceof Uint32Array)) {
          throw new Error('Unexpected random buffer.');
        }

        const value = values.shift();

        if (value === undefined) {
          throw new Error('Random fixture exhausted.');
        }

        array[0] = value;

        return array;
      });

    expect(new CryptoRandomSource().nextInteger(1, 6)).toBe(6);

    expect(spy).toHaveBeenCalledTimes(2);
  });
});
