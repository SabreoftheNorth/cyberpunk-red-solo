import type { Query } from './query';
import type { CampaignId } from '@domain/shared';
import type { MissionId } from '@domain/narrative/missions';

export interface GetMissionParameters {
  readonly campaignId: CampaignId;
  readonly missionId: MissionId;
}

export interface ListMissionsParameters {
  readonly campaignId: CampaignId;
}

export type GetMissionQuery = Query<'mission.get', GetMissionParameters>;

export type ListMissionsQuery = Query<'mission.list', ListMissionsParameters>;

export type MissionQuery = GetMissionQuery | ListMissionsQuery;
