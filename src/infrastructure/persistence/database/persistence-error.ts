import { createApplicationError } from '@application/shared/application-error';

import type { ApplicationError } from '@application/shared/application-error';

export function toPersistenceError(
  error: unknown,
  operation: string,
): ApplicationError {
  const errorName = error instanceof Error ? error.name : 'UnknownError';

  if (errorName === 'ConstraintError') {
    return createApplicationError(
      'CONFLICT',
      'A conflicting database record already exists.',
      {
        operation,
        errorName,
      },
    );
  }

  return createApplicationError(
    'PERSISTENCE_ERROR',
    'The database operation could not be completed.',
    {
      operation,
      errorName,
    },
  );
}
