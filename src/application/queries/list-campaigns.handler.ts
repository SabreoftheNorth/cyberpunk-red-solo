import type { Campaign } from '@domain/campaign';

import type { CampaignRepositoryPort } from '@application/ports/campaign-repository.port';
import type { ApplicationResult } from '@application/shared/application-result';
import type { ExecutionContext } from '@application/shared/execution-context';

import type { QueryHandler } from './query';
import type { ListCampaignsQuery } from './campaign.queries';

import {
  validateCampaignQuery,
  filterAndSortCampaigns,
} from './campaign-query-utils';

export class ListCampaignsHandler implements QueryHandler<
  ListCampaignsQuery,
  readonly Campaign[]
> {
  constructor(private readonly campaigns: CampaignRepositoryPort) {}

  async execute(
    query: ListCampaignsQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<readonly Campaign[]>> {
    const validation = validateCampaignQuery(query.parameters);

    if (!validation.ok) {
      return validation;
    }

    const stored = await this.campaigns.list();

    if (!stored.ok) {
      return stored;
    }

    return filterAndSortCampaigns(stored.value, query.parameters);
  }
}
