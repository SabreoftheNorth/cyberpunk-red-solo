import { createDomainError } from './domain-error';

import { failure, success } from './result';

import type { Result } from './result';

declare const timestampBrand: unique symbol;

export type Timestamp = string & {
  readonly [timestampBrand]: true;
};

const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export function isValidTimestamp(value: unknown): value is Timestamp {
  if (typeof value !== 'string' || !TIMESTAMP_PATTERN.test(value)) {
    return false;
  }

  const milliseconds = Date.parse(value);

  if (!Number.isFinite(milliseconds)) {
    return false;
  }

  return new Date(milliseconds).toISOString() === value;
}

export function parseTimestamp(value: unknown): Result<Timestamp> {
  if (!isValidTimestamp(value)) {
    return failure(
      createDomainError(
        'INVALID_TIMESTAMP',
        'Expected a canonical ISO 8601 UTC timestamp.',
      ),
    );
  }

  return success(value);
}

export function timestampFromEpoch(milliseconds: number): Result<Timestamp> {
  if (!Number.isSafeInteger(milliseconds)) {
    return failure(
      createDomainError(
        'INVALID_TIMESTAMP',
        'Timestamp milliseconds must be a safe integer.',
      ),
    );
  }

  const date = new Date(milliseconds);

  if (!Number.isFinite(date.getTime())) {
    return failure(
      createDomainError(
        'INVALID_TIMESTAMP',
        'Timestamp is outside the supported date range.',
      ),
    );
  }

  return parseTimestamp(date.toISOString());
}

export function compareTimestamps(
  first: Timestamp,
  second: Timestamp,
): -1 | 0 | 1 {
  if (first < second) {
    return -1;
  }

  if (first > second) {
    return 1;
  }

  return 0;
}

export function isTimestampBefore(
  first: Timestamp,
  second: Timestamp,
): boolean {
  return compareTimestamps(first, second) === -1;
}

export function isTimestampAfter(first: Timestamp, second: Timestamp): boolean {
  return compareTimestamps(first, second) === 1;
}
