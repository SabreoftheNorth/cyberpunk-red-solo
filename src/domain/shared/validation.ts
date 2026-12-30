import { createDomainError } from './domain-error';

import { failure, success } from './result';

import type { Result } from './result';

export interface TextConstraints {
  readonly field: string;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly trim?: boolean;
}

export interface NumberConstraints {
  readonly field: string;
  readonly min?: number;
  readonly max?: number;
  readonly integer?: boolean;
}

export function validateText(
  value: unknown,
  constraints: TextConstraints,
): Result<string> {
  const {
    field,
    minLength = 0,
    maxLength = Number.MAX_SAFE_INTEGER,
    trim = true,
  } = constraints;

  if (
    !Number.isSafeInteger(minLength) ||
    !Number.isSafeInteger(maxLength) ||
    minLength < 0 ||
    maxLength < minLength
  ) {
    return failure(
      createDomainError(
        'INVARIANT_VIOLATION',
        'Invalid text validation constraints.',
        { field },
      ),
    );
  }

  if (typeof value !== 'string') {
    return failure(
      createDomainError('VALIDATION_ERROR', `${field} must be a string.`, {
        field,
      }),
    );
  }

  const normalized = trim ? value.trim() : value;

  if (normalized.length < minLength) {
    return failure(
      createDomainError('VALIDATION_ERROR', `${field} is too short.`, {
        field,
        minLength,
        actualLength: normalized.length,
      }),
    );
  }

  if (normalized.length > maxLength) {
    return failure(
      createDomainError('VALIDATION_ERROR', `${field} is too long.`, {
        field,
        maxLength,
        actualLength: normalized.length,
      }),
    );
  }

  return success(normalized);
}

export function validateNumber(
  value: unknown,
  constraints: NumberConstraints,
): Result<number> {
  const { field, min, max, integer = false } = constraints;

  if (
    (min !== undefined && !Number.isFinite(min)) ||
    (max !== undefined && !Number.isFinite(max)) ||
    (min !== undefined && max !== undefined && min > max)
  ) {
    return failure(
      createDomainError(
        'INVARIANT_VIOLATION',
        'Invalid numeric validation constraints.',
        { field },
      ),
    );
  }

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return failure(
      createDomainError(
        'VALIDATION_ERROR',
        `${field} must be a finite number.`,
        { field },
      ),
    );
  }

  if (integer && !Number.isSafeInteger(value)) {
    return failure(
      createDomainError(
        'VALIDATION_ERROR',
        `${field} must be a safe integer.`,
        { field },
      ),
    );
  }

  if (min !== undefined && value < min) {
    return failure(
      createDomainError(
        'VALIDATION_ERROR',
        `${field} is below its minimum value.`,
        {
          field,
          min,
          actual: value,
        },
      ),
    );
  }

  if (max !== undefined && value > max) {
    return failure(
      createDomainError(
        'VALIDATION_ERROR',
        `${field} exceeds its maximum value.`,
        {
          field,
          max,
          actual: value,
        },
      ),
    );
  }

  return success(value);
}

export function validateChoice<const T extends string>(
  value: unknown,
  choices: readonly T[],
  field: string,
): Result<T> {
  const choice = choices.find((candidate) => candidate === value);

  if (choice === undefined) {
    return failure(
      createDomainError(
        'VALIDATION_ERROR',
        `${field} contains an unsupported value.`,
        { field },
      ),
    );
  }

  return success(choice);
}
