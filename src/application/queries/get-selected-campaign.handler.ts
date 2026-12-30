import type { Campaign } from '@domain/campaign';

import type { CampaignRepositoryPort } from '@application/ports/campaign-repository.port';
import type { WorkspaceSelectionRepositoryPort } from '@application/ports/workspace-selection-repository.port';
import type { TransactionPort } from '@application/ports/transaction.port';

import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';
import type { ExecutionContext } from '@application/shared/execution-context';

import { createApplicationError } from '@application/shared/application-error';

import type { QueryHandler } from './query';
import type { GetSelectedCampaignQuery } from './campaign.queries';

export interface SelectedCampaignQueryDependencies {
  readonly campaigns: CampaignRepositoryPort;
  readonly workspaceSelection: WorkspaceSelectionRepositoryPort;
  readonly transaction: TransactionPort;
}

export class GetSelectedCampaignHandler implements QueryHandler<
  GetSelectedCampaignQuery,
  Campaign | null
> {
  constructor(
    private readonly dependencies: SelectedCampaignQueryDependencies,
  ) {}

  async execute(
    _query: GetSelectedCampaignQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<Campaign | null>> {
    const deps = this.dependencies;

    return deps.transaction.run<Campaign | null>(async () => {
      const selected = await deps.workspaceSelection.getSelectedCampaignId();

      if (!selected.ok) {
        return selected;
      }

      if (selected.value === null) {
        return applicationSuccess(null);
      }

      const stored = await deps.campaigns.getById(selected.value);

      if (!stored.ok) {
        return stored;
      }

      if (stored.value.status === 'archived') {
        return applicationFailure(
          createApplicationError(
            'CONFLICT',
            'Workspace selection references an archived campaign.',
            { campaignId: stored.value.id },
          ),
        );
      }

      return applicationSuccess(stored.value);
    });
  }
}
