import type { CampaignId, EntityId } from '@domain/shared/entity-id';

import type { Timestamp } from '@domain/shared/timestamp';

import type { OperationId } from '@application/shared/execution-context';

import type { JsonObject } from './event-data';

export type CampaignEventId = EntityId<'campaign-event'>;

export const CAMPAIGN_EVENT_SCHEMA_VERSION = 1;

export interface CampaignEvent<
  Type extends string = string,
  Payload extends JsonObject = JsonObject,
> {
  readonly id: CampaignEventId;

  readonly schemaVersion: typeof CAMPAIGN_EVENT_SCHEMA_VERSION;

  readonly type: Type;
  readonly campaignId: CampaignId;
  readonly operationId: OperationId;
  readonly occurredAt: Timestamp;
  readonly payload: Payload;
}
