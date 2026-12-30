import { z } from 'zod';

import {
  OBJECTIVE_STATUSES,
  validateObjective,
} from '@domain/narrative/objectives';

import type { Objective } from '@domain/narrative/objectives';

import {
  entityIdSchema,
  revisionSchema,
  timestampSchema,
} from './shared.schema';

export const objectiveSchema = z
  .strictObject({
    id: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('objective')),
    campaignId: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('campaign')),
    missionId: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('mission')),
    title: z.string(),
    description: z.string(),
    required: z.boolean(),
    position: z.number(),
    outcome: z.string(),
    status: z.enum(OBJECTIVE_STATUSES),
    createdAt: timestampSchema,
    updatedAt: timestampSchema,
    revision: revisionSchema,
  })
  .transform((record, context): Objective => {
    const result = validateObjective(record);

    if (!result.ok) {
      context.addIssue({
        code: 'custom',
        message: result.error.message,
      });

      return z.NEVER;
    }

    return result.value;
  });

export function parseObjective(value: unknown): Objective {
  return objectiveSchema.parse(value);
}
