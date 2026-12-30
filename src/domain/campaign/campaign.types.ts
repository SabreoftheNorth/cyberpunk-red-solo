import type { EntityMetadata } from '@domain/shared/entity';

import type {
  CAMPAIGN_APPROACHES,
  CAMPAIGN_NON_ARCHIVED_STATUSES,
  CAMPAIGN_STATUSES,
} from './campaign.constants';

export type CampaignApproach = (typeof CAMPAIGN_APPROACHES)[number];

export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export type CampaignNonArchivedStatus =
  (typeof CAMPAIGN_NON_ARCHIVED_STATUSES)[number];

export interface CampaignDetails {
  readonly name: string;
  readonly description: string;
  readonly approach: CampaignApproach;
  readonly setting: string;
  readonly settingYear?: number;
  readonly startingLocation?: string;
  readonly notes: string;
}

export type CampaignLifecycle =
  | {
      readonly status: CampaignNonArchivedStatus;
      readonly archivedFromStatus?: never;
    }
  | {
      readonly status: 'archived';
      readonly archivedFromStatus: CampaignNonArchivedStatus;
    };

export type Campaign = EntityMetadata<'campaign'> &
  CampaignDetails &
  CampaignLifecycle;

export interface CreateCampaignInput {
  readonly name: string;
  readonly approach: CampaignApproach;
  readonly description?: string;
  readonly setting?: string;
  readonly settingYear?: number;
  readonly startingLocation?: string;
  readonly notes?: string;
}

export interface UpdateCampaignInput {
  readonly name?: string;
  readonly description?: string;
  readonly approach?: CampaignApproach;
  readonly setting?: string;
  readonly settingYear?: number | null;
  readonly startingLocation?: string | null;
  readonly notes?: string;
}
