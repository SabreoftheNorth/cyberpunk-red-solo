import { z } from 'zod';

import { CHAPTER_STATUSES, validateChapter } from '@domain/narrative/chapters';

import type { Chapter } from '@domain/narrative/chapters';

import {
  entityIdSchema,
  revisionSchema,
  timestampSchema,
} from './shared.schema';

export const chapterSchema = z
  .strictObject({
    id: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('chapter')),
    campaignId: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('campaign')),
    title: z.string(),
    description: z.string(),
    position: z.number(),
    status: z.enum(CHAPTER_STATUSES),
    notes: z.string(),
    createdAt: timestampSchema,
    updatedAt: timestampSchema,
    revision: revisionSchema,
  })
  .transform((record, context): Chapter => {
    const result = validateChapter(record);

    if (!result.ok) {
      context.addIssue({
        code: 'custom',
        message: result.error.message,
      });

      return z.NEVER;
    }

    return result.value;
  });

export function parseChapter(value: unknown): Chapter {
  return chapterSchema.parse(value);
}
