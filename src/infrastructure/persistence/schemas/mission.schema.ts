import { z } from 'zod';

import {
  MISSION_STATUSES,
  MISSION_CATEGORIES,
  MISSION_ORIGINS,
  validateMission,
} from '@domain/narrative/missions';

import type { Mission } from '@domain/narrative/missions';

import {
  entityIdSchema,
  revisionSchema,
  timestampSchema,
} from './shared.schema';

export const missionSchema = z
  .strictObject({
    id: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('mission')),
    campaignId: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('campaign')),
    chapterId: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('chapter'))
      .optional(),
    category: z.enum(MISSION_CATEGORIES),
    origin: z.enum(MISSION_ORIGINS),
    outcome: z.string(),
    title: z.string(),
    description: z.string(),
    position: z.number(),
    status: z.enum(MISSION_STATUSES),
    notes: z.string(),
    createdAt: timestampSchema,
    updatedAt: timestampSchema,
    revision: revisionSchema,
  })
  .transform((record, context): Mission => {
    const { chapterId, ...required } = record;
    const result = validateMission({
      ...required,
      ...(chapterId !== undefined ? { chapterId } : {}),
    });

    if (!result.ok) {
      context.addIssue({
        code: 'custom',
        message: result.error.message,
      });

      return z.NEVER;
    }

    return result.value;
  });

export function parseMission(value: unknown): Mission {
  return missionSchema.parse(value);
}
