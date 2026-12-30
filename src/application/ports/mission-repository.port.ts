import type { Mission, MissionId } from '@domain/narrative/missions';

import type { CampaignId } from '@domain/shared';
import type { ApplicationResult } from '../shared/application-result';

export interface MissionRepositoryPort {
  create(mission: Mission): Promise<ApplicationResult<void>>;

  getById(
    campaignId: CampaignId,
    missionId: MissionId,
  ): Promise<ApplicationResult<Mission>>;

  listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly Mission[]>>;

  update(
    mission: Mission,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>>;
}
