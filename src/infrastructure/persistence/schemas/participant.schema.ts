import { z } from 'zod';

import {
  PARTICIPANT_STATUSES,
  PARTICIPATION_TYPES,
  validateParticipant,
} from '@domain/campaign/participants';

import type { CampaignParticipant } from '@domain/campaign/participants';

import {
  entityIdSchema,
  revisionSchema,
  timestampSchema,
} from './shared.schema';

export const participantSchema = z
  .strictObject({
    id: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('participant')),
    campaignId: z
      .string()
      .refine((value) => value === value.toLowerCase())
      .pipe(entityIdSchema('campaign')),
    name: z.string(),
    alias: z.string().optional(),
    role: z.string().optional(),
    participationType: z.enum(PARTICIPATION_TYPES),
    status: z.enum(PARTICIPANT_STATUSES),
    notes: z.string(),
    createdAt: timestampSchema,
    updatedAt: timestampSchema,
    revision: revisionSchema,
  })
  .transform((record, context): CampaignParticipant => {
    const { alias, role, ...remaining } = record;

    const candidate: CampaignParticipant = {
      ...remaining,
      ...(alias !== undefined ? { alias } : {}),
      ...(role !== undefined ? { role } : {}),
    };

    const result = validateParticipant(candidate);

    if (!result.ok) {
      context.addIssue({
        code: 'custom',
        message: result.error.message,
      });

      return z.NEVER;
    }

    return result.value;
  });

export function parseParticipant(value: unknown): CampaignParticipant {
  return participantSchema.parse(value);
}
