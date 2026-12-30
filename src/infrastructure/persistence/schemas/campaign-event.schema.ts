import { z } from 'zod';

import {
  CAMPAIGN_EVENT_SCHEMA_VERSION,
  isJsonObject,
} from '@application/events/index';

import type { CampaignEvent, JsonObject } from '@application/events/index';

import { entityIdSchema, timestampSchema } from './shared.schema';

export const campaignEventSchema = z.strictObject({
  id: entityIdSchema('campaign-event'),

  schemaVersion: z.literal(CAMPAIGN_EVENT_SCHEMA_VERSION),

  type: z.string().regex(/^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/),

  campaignId: entityIdSchema('campaign'),

  operationId: entityIdSchema('operation'),

  occurredAt: timestampSchema,

  payload: z.custom<JsonObject>(isJsonObject, {
    message: 'Event payload must be JSON-compatible.',
  }),
});

export function parseCampaignEvent(value: unknown): CampaignEvent {
  return campaignEventSchema.parse(value);
}
