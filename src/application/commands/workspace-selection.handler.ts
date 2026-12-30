import type { Campaign } from '@domain/campaign';

import type { CampaignRepositoryPort } from '@application/ports/campaign-repository.port';
import type { WorkspaceSelectionRepositoryPort } from '@application/ports/workspace-selection-repository.port';
import type { TransactionPort } from '@application/ports/transaction.port';
import type { ClockPort } from '@application/ports/clock.port';

import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';
import type { ExecutionContext } from '@application/shared/execution-context';

import { createApplicationError } from '@application/shared/application-error';

import type { CommandHandler } from './command';

import type {
  SelectCampaignCommand,
  ClearCampaignSelectionCommand,
} from './campaign.commands';

export interface WorkspaceSelectionDependencies {
  readonly campaigns: CampaignRepositoryPort;
  readonly workspaceSelection: WorkspaceSelectionRepositoryPort;
  readonly transaction: TransactionPort;
  readonly clock: ClockPort;
}

export class SelectCampaignHandler implements CommandHandler<
  SelectCampaignCommand,
  Campaign
> {
  constructor(private readonly dependencies: WorkspaceSelectionDependencies) {}

  async execute(
    command: SelectCampaignCommand,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<Campaign>> {
    const deps = this.dependencies;

    return deps.transaction.run(async () => {
      const stored = await deps.campaigns.getById(command.payload.campaignId);

      if (!stored.ok) {
        return stored;
      }

      const campaign = stored.value;

      if (campaign.status === 'archived') {
        return applicationFailure(
          createApplicationError(
            'CONFLICT',
            'Archived campaigns cannot be selected.',
            { campaignId: campaign.id },
          ),
        );
      }

      const saved = await deps.workspaceSelection.setSelectedCampaignId(
        campaign.id,
        deps.clock.now(),
      );

      if (!saved.ok) {
        return saved;
      }

      return applicationSuccess(campaign);
    });
  }
}

export class ClearCampaignSelectionHandler implements CommandHandler<
  ClearCampaignSelectionCommand,
  null
> {
  constructor(private readonly dependencies: WorkspaceSelectionDependencies) {}

  async execute(
    _command: ClearCampaignSelectionCommand,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<null>> {
    const deps = this.dependencies;

    return deps.transaction.run(async () => {
      const cleared = await deps.workspaceSelection.clearSelectedCampaignId();

      if (!cleared.ok) {
        return cleared;
      }

      return applicationSuccess(null);
    });
  }
}
