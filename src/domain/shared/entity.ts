import { createDomainError } from './domain-error';

import { failure, success } from './result';

import { isTimestampBefore, isValidTimestamp } from './timestamp';

import { isValidEntityId } from './entity-id';

import type { EntityId } from './entity-id';
import type { Timestamp } from './timestamp';
import type { Result } from './result';

export interface EntityMetadata<Kind extends string> {
  readonly id: EntityId<Kind>;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
  readonly revision: number;
}

export function createEntityMetadata<Kind extends string>(
  id: EntityId<Kind>,
  timestamp: Timestamp,
): Result<EntityMetadata<Kind>> {
  if (!isValidEntityId(id)) {
    return failure(
      createDomainError('INVALID_IDENTIFIER', 'Entity identifier is invalid.'),
    );
  }

  if (!isValidTimestamp(timestamp)) {
    return failure(
      createDomainError(
        'INVALID_TIMESTAMP',
        'Entity creation timestamp is invalid.',
      ),
    );
  }

  return success({
    id,
    createdAt: timestamp,
    updatedAt: timestamp,
    revision: 1,
  });
}

export function validateEntityMetadata<Kind extends string>(
  metadata: EntityMetadata<Kind>,
): Result<EntityMetadata<Kind>> {
  if (!isValidEntityId(metadata.id)) {
    return failure(
      createDomainError('INVALID_IDENTIFIER', 'Entity identifier is invalid.'),
    );
  }

  if (
    !isValidTimestamp(metadata.createdAt) ||
    !isValidTimestamp(metadata.updatedAt)
  ) {
    return failure(
      createDomainError(
        'INVALID_TIMESTAMP',
        'Entity metadata contains an invalid timestamp.',
      ),
    );
  }

  if (isTimestampBefore(metadata.updatedAt, metadata.createdAt)) {
    return failure(
      createDomainError(
        'INVARIANT_VIOLATION',
        'Entity update time cannot precede creation time.',
      ),
    );
  }

  if (!Number.isSafeInteger(metadata.revision) || metadata.revision < 1) {
    return failure(
      createDomainError(
        'INVARIANT_VIOLATION',
        'Entity revision must be a positive safe integer.',
      ),
    );
  }

  return success(metadata);
}

export function reviseEntityMetadata<Kind extends string>(
  metadata: EntityMetadata<Kind>,
  timestamp: Timestamp,
): Result<EntityMetadata<Kind>> {
  const validation = validateEntityMetadata(metadata);

  if (!validation.ok) {
    return validation;
  }

  if (!isValidTimestamp(timestamp)) {
    return failure(
      createDomainError(
        'INVALID_TIMESTAMP',
        'Entity update timestamp is invalid.',
      ),
    );
  }

  if (isTimestampBefore(timestamp, metadata.updatedAt)) {
    return failure(
      createDomainError(
        'INVALID_TIMESTAMP',
        'Entity update time cannot move backwards.',
      ),
    );
  }

  if (metadata.revision >= Number.MAX_SAFE_INTEGER) {
    return failure(
      createDomainError(
        'INVARIANT_VIOLATION',
        'Entity revision limit has been reached.',
      ),
    );
  }

  return success({
    ...metadata,
    updatedAt: timestamp,
    revision: metadata.revision + 1,
  });
}
