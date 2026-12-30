import type { Campaign } from '@domain/campaign';

import type { CampaignRepositoryPort } from '@application/ports/campaign-repository.port';
import type { ApplicationResult } from '@application/shared/application-result';
import type { ExecutionContext } from '@application/shared/execution-context';

import type { QueryHandler } from './query';
import type { GetCampaignQuery } from './campaign.queries';

export class GetCampaignHandler implements QueryHandler<
  GetCampaignQuery,
  Campaign
> {
  constructor(private readonly campaigns: CampaignRepositoryPort) {}

  async execute(
    query: GetCampaignQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<Campaign>> {
    return this.campaigns.getById(query.parameters.campaignId);
  }
}
