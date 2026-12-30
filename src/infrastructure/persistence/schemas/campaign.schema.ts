import { z } from 'zod';

import {
  CAMPAIGN_APPROACHES,
  CAMPAIGN_NON_ARCHIVED_STATUSES,
  validateCampaign,
} from '@domain/campaign';

import type { Campaign } from '@domain/campaign';

import {
  entityIdSchema,
  revisionSchema,
  timestampSchema,
} from './shared.schema';

const campaignFields = {
  id: z
    .string()
    .refine((value) => value === value.toLowerCase(), {
      message: 'Campaign identifier must be canonical lowercase.',
    })
    .pipe(entityIdSchema('campaign')),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  revision: revisionSchema,
  name: z.string(),
  description: z.string(),
  approach: z.enum(CAMPAIGN_APPROACHES),
  setting: z.string(),
  settingYear: z.number().optional(),
  startingLocation: z.string().optional(),
  notes: z.string(),
};

const nonArchivedCampaignSchema = z.strictObject({
  ...campaignFields,
  status: z.enum(CAMPAIGN_NON_ARCHIVED_STATUSES),
});

const archivedCampaignSchema = z.strictObject({
  ...campaignFields,
  status: z.literal('archived'),
  archivedFromStatus: z.enum(CAMPAIGN_NON_ARCHIVED_STATUSES),
});

export const campaignSchema = z
  .discriminatedUnion('status', [
    nonArchivedCampaignSchema,
    archivedCampaignSchema,
  ])
  .transform((record, context): Campaign => {
    const { settingYear, startingLocation, ...remaining } = record;

    const candidate: Campaign = {
      ...remaining,
      ...(settingYear !== undefined ? { settingYear } : {}),
      ...(startingLocation !== undefined ? { startingLocation } : {}),
    };

    const result = validateCampaign(candidate);

    if (!result.ok) {
      context.addIssue({
        code: 'custom',
        message: result.error.message,
      });

      return z.NEVER;
    }

    return result.value;
  });

export function parseCampaign(value: unknown): Campaign {
  return campaignSchema.parse(value);
}
