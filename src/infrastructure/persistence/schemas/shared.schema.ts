import { z } from 'zod';

import { parseEntityId } from '@domain/shared/entity-id';

import { isValidTimestamp } from '@domain/shared/timestamp';

import type { EntityId } from '@domain/shared/entity-id';

import type { Timestamp } from '@domain/shared/timestamp';

export function entityIdSchema<Kind extends string>(kind: Kind) {
  return z.string().transform((value, context): EntityId<Kind> => {
    const result = parseEntityId(value, kind);

    if (!result.ok) {
      context.addIssue({
        code: 'custom',
        message: result.error.message,
      });

      return z.NEVER;
    }

    return result.value;
  });
}

export const timestampSchema = z
  .string()
  .refine(isValidTimestamp, {
    message: 'Invalid UTC timestamp.',
  })
  .transform((value): Timestamp => value as Timestamp);

export const revisionSchema = z
  .number()
  .int()
  .min(1)
  .max(Number.MAX_SAFE_INTEGER);
