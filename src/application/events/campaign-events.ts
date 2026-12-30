import type { CampaignApproach, CampaignStatus } from '@domain/campaign';

import type { CampaignEvent } from './campaign-event';

export const CAMPAIGN_EVENT_TYPES = [
  'campaign.created',
  'campaign.updated',
  'campaign.activated',
  'campaign.paused',
  'campaign.completed',
  'campaign.archived',
  'campaign.restored',
] as const;

export type CampaignEventType = (typeof CAMPAIGN_EVENT_TYPES)[number];

export type CampaignCreatedPayload = {
  readonly name: string;
  readonly approach: CampaignApproach;
  readonly status: 'draft';
  readonly revision: number;
};

export type CampaignUpdatedPayload = {
  readonly previousRevision: number;
  readonly revision: number;
  readonly changedFields: readonly string[];
};

export type CampaignLifecyclePayload = {
  readonly previousStatus: CampaignStatus;
  readonly status: CampaignStatus;
  readonly previousRevision: number;
  readonly revision: number;
};

export type CampaignLifecycleEventType = Exclude<
  CampaignEventType,
  'campaign.created' | 'campaign.updated'
>;

export type CampaignCreatedEvent = CampaignEvent<
  'campaign.created',
  CampaignCreatedPayload
>;

export type CampaignUpdatedEvent = CampaignEvent<
  'campaign.updated',
  CampaignUpdatedPayload
>;

export type CampaignLifecycleEvent = CampaignEvent<
  CampaignLifecycleEventType,
  CampaignLifecyclePayload
>;

export type CampaignApplicationEvent =
  CampaignCreatedEvent | CampaignUpdatedEvent | CampaignLifecycleEvent;
