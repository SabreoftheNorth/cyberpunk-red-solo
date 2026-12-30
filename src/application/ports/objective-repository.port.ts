import type { Objective, ObjectiveId } from '@domain/narrative/objectives';

import type { CampaignId } from '@domain/shared';
import type { ApplicationResult } from '../shared/application-result';

export interface ObjectiveRepositoryPort {
  create(objective: Objective): Promise<ApplicationResult<void>>;

  getById(
    campaignId: CampaignId,
    objectiveId: ObjectiveId,
  ): Promise<ApplicationResult<Objective>>;

  listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly Objective[]>>;

  update(
    objective: Objective,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>>;
}
