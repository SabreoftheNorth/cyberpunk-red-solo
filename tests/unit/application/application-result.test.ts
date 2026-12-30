import { describe, expect, it } from 'vitest';

import {
  APPLICATION_ERROR_CODES,
  createApplicationError,
  isApplicationErrorCode,
  fromDomainError,
  unexpectedApplicationError,
  applicationSuccess,
  applicationFailure,
  fromDomainResult,
} from '@application/shared/index';

import { createDomainError, success, failure } from '@domain/shared/index';

describe('Application errors', () => {
  it('creates structured application errors', () => {
    expect(
      createApplicationError('PERSISTENCE_ERROR', 'Storage unavailable.'),
    ).toEqual({
      code: 'PERSISTENCE_ERROR',
      message: 'Storage unavailable.',
    });
  });

  it('preserves error details', () => {
    expect(
      createApplicationError('CONFLICT', 'Revision conflict.', {
        expectedRevision: 2,
      }).details,
    ).toEqual({
      expectedRevision: 2,
    });
  });

  it('copies error details', () => {
    const details = { revision: 2 };

    const error = createApplicationError(
      'CONFLICT',
      'Revision conflict.',
      details,
    );

    details.revision = 3;

    expect(error.details?.revision).toBe(2);
  });

  it('recognizes registered error codes', () => {
    for (const code of APPLICATION_ERROR_CODES) {
      expect(isApplicationErrorCode(code)).toBe(true);
    }
  });

  it('rejects unknown error codes', () => {
    expect(isApplicationErrorCode('UNKNOWN')).toBe(false);

    expect(isApplicationErrorCode(null)).toBe(false);
  });

  it('preserves original domain errors', () => {
    const error = createDomainError('INVALID_STATE', 'Invalid mission state.');

    expect(fromDomainError(error)).toEqual({
      code: 'DOMAIN_ERROR',
      message: error.message,
      domainError: error,
    });
  });

  it('creates unexpected application errors', () => {
    expect(unexpectedApplicationError().code).toBe('UNEXPECTED_ERROR');
  });

  it('supports custom unexpected error messages', () => {
    expect(unexpectedApplicationError('Example').message).toBe('Example');
  });
});

describe('Application results', () => {
  it('creates successful results', () => {
    expect(applicationSuccess(10)).toEqual(success(10));
  });

  it('creates failed results', () => {
    const error = createApplicationError('NOT_FOUND', 'Record not found.');

    expect(applicationFailure(error)).toEqual(failure(error));
  });

  it('preserves successful domain results', () => {
    expect(fromDomainResult(success(10))).toEqual(success(10));
  });

  it('converts failed domain results', () => {
    const error = createDomainError('VALIDATION_ERROR', 'Invalid value.');

    expect(fromDomainResult(failure(error))).toEqual(
      failure(fromDomainError(error)),
    );
  });
});
