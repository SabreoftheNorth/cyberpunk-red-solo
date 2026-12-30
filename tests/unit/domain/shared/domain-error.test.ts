import { describe, expect, it } from 'vitest';

import {
  DOMAIN_ERROR_CODES,
  createDomainError,
  isDomainErrorCode,
} from '@domain/shared/domain-error';

describe('Domain errors', () => {
  it('creates structured domain errors', () => {
    expect(createDomainError('VALIDATION_ERROR', 'Invalid value.')).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Invalid value.',
    });
  });

  it('supports error details', () => {
    expect(
      createDomainError('NOT_FOUND', 'Entity not found.', { id: 'example' })
        .details,
    ).toEqual({
      id: 'example',
    });
  });

  it('copies supplied details', () => {
    const details = { field: 'name' };

    const error = createDomainError(
      'VALIDATION_ERROR',
      'Invalid name.',
      details,
    );

    details.field = 'description';

    expect(error.details?.field).toBe('name');
  });

  it('omits unspecified details', () => {
    const error = createDomainError('INVALID_STATE', 'Invalid state.');

    expect(error).not.toHaveProperty('details');
  });

  it('recognizes every registered error code', () => {
    for (const code of DOMAIN_ERROR_CODES) {
      expect(isDomainErrorCode(code)).toBe(true);
    }
  });

  it('rejects unknown error codes', () => {
    expect(isDomainErrorCode('UNKNOWN')).toBe(false);
    expect(isDomainErrorCode(null)).toBe(false);
  });
});
