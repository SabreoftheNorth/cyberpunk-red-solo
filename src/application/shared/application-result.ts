import { failure, mapError, success } from '@domain/shared/result';

import type { Result } from '@domain/shared/result';

import { fromDomainError } from './application-error';

import type { ApplicationError } from './application-error';

export type ApplicationResult<T> = Result<T, ApplicationError>;

export function applicationSuccess<T>(value: T): ApplicationResult<T> {
  return success(value);
}

export function applicationFailure(
  error: ApplicationError,
): ApplicationResult<never> {
  return failure(error);
}

export function fromDomainResult<T>(result: Result<T>): ApplicationResult<T> {
  return mapError(result, fromDomainError);
}
