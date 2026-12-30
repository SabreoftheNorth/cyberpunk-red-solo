import type { Query } from './query';
import type { CampaignId } from '@domain/shared';
import type { ObjectiveId } from '@domain/narrative/objectives';

export interface GetObjectiveParameters {
  readonly campaignId: CampaignId;
  readonly objectiveId: ObjectiveId;
}

export interface ListObjectivesParameters {
  readonly campaignId: CampaignId;
}

export type GetObjectiveQuery = Query<'objective.get', GetObjectiveParameters>;

export type ListObjectivesQuery = Query<
  'objective.list',
  ListObjectivesParameters
>;

export type ObjectiveQuery = GetObjectiveQuery | ListObjectivesQuery;
