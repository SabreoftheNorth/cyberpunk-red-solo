import { describe, expect, it } from 'vitest';

import {
  isValidTimestamp,
  parseTimestamp,
  timestampFromEpoch,
  compareTimestamps,
  isTimestampBefore,
  isTimestampAfter,
} from '@domain/shared/timestamp';

const EARLIER = '2026-01-01T00:00:00.000Z';
const LATER = '2026-01-02T00:00:00.000Z';

function timestamp(value: string) {
  const result = parseTimestamp(value);

  if (!result.ok) {
    throw new Error('Invalid test timestamp.');
  }

  return result.value;
}

describe('Timestamps', () => {
  it('accepts canonical UTC timestamps', () => {
    expect(isValidTimestamp(EARLIER)).toBe(true);
  });

  it('parses valid timestamps', () => {
    expect(parseTimestamp(EARLIER)).toEqual({
      ok: true,
      value: EARLIER,
    });
  });

  it.each([
    '',
    null,
    undefined,
    123,
    '2026-01-01',
    '2026-01-01T00:00:00Z',
    '2026-01-01T00:00:00.000+00:00',
    '2026-02-30T00:00:00.000Z',
    '2026-13-01T00:00:00.000Z',
    '2026-01-01T25:00:00.000Z',
    '2026-01-01T00:00:60.000Z',
  ])('rejects invalid timestamp input: %s', (value) => {
    expect(isValidTimestamp(value)).toBe(false);
  });

  it('accepts valid leap-year dates', () => {
    expect(isValidTimestamp('2024-02-29T00:00:00.000Z')).toBe(true);
  });

  it('rejects invalid leap-year dates', () => {
    expect(isValidTimestamp('2025-02-29T00:00:00.000Z')).toBe(false);
  });

  it('returns a structured timestamp error', () => {
    expect(parseTimestamp('invalid')).toMatchObject({
      ok: false,
      error: {
        code: 'INVALID_TIMESTAMP',
      },
    });
  });

  it('converts epoch milliseconds', () => {
    expect(timestampFromEpoch(0)).toEqual({
      ok: true,
      value: '1970-01-01T00:00:00.000Z',
    });
  });

  it.each([
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    1.5,
    Number.MAX_SAFE_INTEGER,
  ])('rejects invalid epoch input: %s', (value) => {
    expect(timestampFromEpoch(value).ok).toBe(false);
  });

  it('compares earlier timestamps', () => {
    expect(compareTimestamps(timestamp(EARLIER), timestamp(LATER))).toBe(-1);
  });

  it('compares later timestamps', () => {
    expect(compareTimestamps(timestamp(LATER), timestamp(EARLIER))).toBe(1);
  });

  it('compares equal timestamps', () => {
    expect(compareTimestamps(timestamp(EARLIER), timestamp(EARLIER))).toBe(0);
  });

  it('detects earlier timestamps', () => {
    expect(isTimestampBefore(timestamp(EARLIER), timestamp(LATER))).toBe(true);
  });

  it('detects later timestamps', () => {
    expect(isTimestampAfter(timestamp(LATER), timestamp(EARLIER))).toBe(true);
  });

  it('does not consider equal timestamps earlier or later', () => {
    const value = timestamp(EARLIER);

    expect(isTimestampBefore(value, value)).toBe(false);
    expect(isTimestampAfter(value, value)).toBe(false);
  });
});
