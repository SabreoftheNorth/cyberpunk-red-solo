import type { DomainError } from './domain-error';

export interface Success<T> {
  readonly ok: true;
  readonly value: T;
}

export interface Failure<E> {
  readonly ok: false;
  readonly error: E;
}

export type Result<T, E = DomainError> = Success<T> | Failure<E>;

export function success<T>(value: T): Success<T> {
  return {
    ok: true,
    value,
  };
}

export function failure<E>(error: E): Failure<E> {
  return {
    ok: false,
    error,
  };
}

export function isSuccess<T, E>(result: Result<T, E>): result is Success<T> {
  return result.ok;
}

export function isFailure<T, E>(result: Result<T, E>): result is Failure<E> {
  return !result.ok;
}

export function mapResult<T, U, E>(
  result: Result<T, E>,
  transform: (value: T) => U,
): Result<U, E> {
  if (!result.ok) {
    return result;
  }

  return success(transform(result.value));
}

export function flatMapResult<T, U, E, F>(
  result: Result<T, E>,
  transform: (value: T) => Result<U, F>,
): Result<U, E | F> {
  if (!result.ok) {
    return result;
  }

  return transform(result.value);
}

export function mapError<T, E, F>(
  result: Result<T, E>,
  transform: (error: E) => F,
): Result<T, F> {
  if (result.ok) {
    return result;
  }

  return failure(transform(result.error));
}

export function unwrapOr<T, E>(result: Result<T, E>, fallback: T): T {
  return result.ok ? result.value : fallback;
}

export function collectResults<T, E>(
  results: readonly Result<T, E>[],
): Result<readonly T[], E> {
  const values: T[] = [];

  for (const result of results) {
    if (!result.ok) {
      return result;
    }

    values.push(result.value);
  }

  return success(values);
}
