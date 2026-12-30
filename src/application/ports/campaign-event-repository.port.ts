import type { CampaignId } from '@domain/shared/entity-id';

import type { CampaignEvent } from '@application/events/campaign-event';

import type { ApplicationResult } from '@application/shared/application-result';

export interface CampaignEventRepositoryPort {
  append(event: CampaignEvent): Promise<ApplicationResult<void>>;

  listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly CampaignEvent[]>>;
}
