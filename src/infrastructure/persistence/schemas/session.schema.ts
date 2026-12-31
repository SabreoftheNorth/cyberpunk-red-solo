import { z } from 'zod';
import { SESSION_STATUSES, validateSession } from '@domain/narrative/sessions';
import type { Session } from '@domain/narrative/sessions';
import {
  entityIdSchema,
  revisionSchema,
  timestampSchema,
} from './shared.schema';
const canonicalId = <K extends string>(kind: K) =>
  z
    .string()
    .refine((v) => v === v.toLowerCase())
    .pipe(entityIdSchema(kind));
export const sessionSchema = z
  .strictObject({
    id: canonicalId('session'),
    campaignId: canonicalId('campaign'),
    title: z.string(),
    number: z.number(),
    summary: z.string(),
    notes: z.string(),
    missionIds: z.array(canonicalId('mission')),
    sceneIds: z.array(canonicalId('scene')),
    status: z.enum(SESSION_STATUSES),
    startedAt: timestampSchema.optional(),
    endedAt: timestampSchema.optional(),
    createdAt: timestampSchema,
    updatedAt: timestampSchema,
    revision: revisionSchema,
  })
  .transform((record, context): Session => {
    const { startedAt, endedAt, ...rest } = record;
    // Runtime domain validation checks the discriminated lifecycle before returning.
    const result = validateSession({
      ...rest,
      ...(startedAt !== undefined ? { startedAt } : {}),
      ...(endedAt !== undefined ? { endedAt } : {}),
    } as Session);
    if (!result.ok) {
      context.addIssue({ code: 'custom', message: result.error.message });
      return z.NEVER;
    }
    return result.value;
  });
export function parseSession(value: unknown): Session {
  return sessionSchema.parse(value);
}
