export const DOMAIN_ERROR_CODES = [
  'VALIDATION_ERROR',
  'INVALID_IDENTIFIER',
  'INVALID_TIMESTAMP',
  'INVALID_STATE',
  'NOT_FOUND',
  'ALREADY_EXISTS',
  'CAMPAIGN_MISMATCH',
  'INVARIANT_VIOLATION',
  'CONFLICT',
] as const;

export type DomainErrorCode = (typeof DOMAIN_ERROR_CODES)[number];

export type DomainErrorDetail = string | number | boolean | null;

export interface DomainError {
  readonly code: DomainErrorCode;
  readonly message: string;

  readonly details?: Readonly<Record<string, DomainErrorDetail>>;
}

export function createDomainError(
  code: DomainErrorCode,
  message: string,
  details?: Readonly<Record<string, DomainErrorDetail>>,
): DomainError {
  if (details === undefined) {
    return {
      code,
      message,
    };
  }

  return {
    code,
    message,
    details: { ...details },
  };
}

export function isDomainErrorCode(value: unknown): value is DomainErrorCode {
  return DOMAIN_ERROR_CODES.some((code) => code === value);
}
