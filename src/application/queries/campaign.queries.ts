import type { CampaignId } from '@domain/shared';

import type { CampaignApproach, CampaignStatus } from '@domain/campaign';

import type { Query } from './query';

export const CAMPAIGN_SORT_OPTIONS = [
  'created-ascending',
  'created-descending',
  'updated-descending',
  'name-ascending',
] as const;

export type CampaignSortOption = (typeof CAMPAIGN_SORT_OPTIONS)[number];

export interface GetCampaignParameters {
  readonly campaignId: CampaignId;
}

export interface ListCampaignsParameters {
  readonly statuses?: readonly CampaignStatus[];
  readonly approaches?: readonly CampaignApproach[];
  readonly search?: string;
  readonly sort?: CampaignSortOption;
}

export type GetCampaignQuery = Query<'campaign.get', GetCampaignParameters>;

export type ListCampaignsQuery = Query<
  'campaign.list',
  ListCampaignsParameters
>;

export type GetSelectedCampaignQuery = Query<
  'workspace.get-selected-campaign',
  null
>;

export type CampaignQuery =
  GetCampaignQuery | ListCampaignsQuery | GetSelectedCampaignQuery;
