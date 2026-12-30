import { z } from 'zod';

import { SCENE_STATUSES, validateScene } from '@domain/narrative/scenes';

import type { Scene } from '@domain/narrative/scenes';

import {
  entityIdSchema,
  revisionSchema,
  timestampSchema,
} from './shared.schema';

export const sceneSchema = z
  .strictObject({
    id: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('scene')),
    campaignId: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('campaign')),
    missionId: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('mission'))
      .optional(),
    location: z.string().optional(),
    outcome: z.string(),
    title: z.string(),
    description: z.string(),
    position: z.number(),
    status: z.enum(SCENE_STATUSES),
    createdAt: timestampSchema,
    updatedAt: timestampSchema,
    revision: revisionSchema,
  })
  .transform((record, context): Scene => {
    const { missionId, location, ...required } = record;
    const result = validateScene({
      ...required,
      ...(missionId !== undefined ? { missionId } : {}),
      ...(location !== undefined ? { location } : {}),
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

export function parseScene(value: unknown): Scene {
  return sceneSchema.parse(value);
}
