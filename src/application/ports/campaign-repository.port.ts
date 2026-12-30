import type { Campaign } from '@domain/campaign';
import type { CampaignId } from '@domain/shared';

import type { ApplicationResult } from '../shared/application-result';

export interface CampaignRepositoryPort {
  create(campaign: Campaign): Promise<ApplicationResult<void>>;

  getById(id: CampaignId): Promise<ApplicationResult<Campaign>>;

  list(): Promise<ApplicationResult<readonly Campaign[]>>;

  update(
    campaign: Campaign,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>>;
}
