import type { DomainError } from '@domain/shared/domain-error';

export const APPLICATION_ERROR_CODES = [
  'DOMAIN_ERROR',
  'VALIDATION_ERROR',
  'NOT_FOUND',
  'CONFLICT',
  'PERSISTENCE_ERROR',
  'DEPENDENCY_ERROR',
  'CANCELLED',
  'UNEXPECTED_ERROR',
] as const;

export type ApplicationErrorCode = (typeof APPLICATION_ERROR_CODES)[number];

export type ApplicationErrorDetail = string | number | boolean | null;

export interface ApplicationError {
  readonly code: ApplicationErrorCode;
  readonly message: string;

  readonly details?: Readonly<Record<string, ApplicationErrorDetail>>;

  readonly domainError?: DomainError;
}

export function createApplicationError(
  code: ApplicationErrorCode,
  message: string,
  details?: Readonly<Record<string, ApplicationErrorDetail>>,
): ApplicationError {
  return {
    code,
    message,
    ...(details === undefined ? {} : { details: { ...details } }),
  };
}

export function isApplicationErrorCode(
  value: unknown,
): value is ApplicationErrorCode {
  return APPLICATION_ERROR_CODES.some((code) => code === value);
}

export function fromDomainError(error: DomainError): ApplicationError {
  return {
    code: 'DOMAIN_ERROR',
    message: error.message,
    domainError: error,
  };
}

export function unexpectedApplicationError(
  message = 'An unexpected application error occurred.',
): ApplicationError {
  return createApplicationError('UNEXPECTED_ERROR', message);
}
