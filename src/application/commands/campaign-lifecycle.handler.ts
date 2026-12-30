import {
  activateCampaign,
  pauseCampaign,
  completeCampaign,
  archiveCampaign,
  restoreCampaign,
} from '@domain/campaign';

import type { Campaign } from '@domain/campaign';
import type { Result, Timestamp } from '@domain/shared';

import {
  applicationSuccess,
  applicationFailure,
  fromDomainResult,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { withCampaignContext } from '@application/shared/execution-context';
import type { ExecutionContext } from '@application/shared/execution-context';

import type {
  CampaignLifecycleEventType,
  CampaignLifecyclePayload,
} from '@application/events/campaign-events';

import type { WorkspaceSelectionRepositoryPort } from '@application/ports/workspace-selection-repository.port';

import type { CommandHandler } from './command';
import type { CampaignLifecycleCommand } from './campaign.commands';
import type { CampaignCommandDependencies } from './campaign-command-dependencies';

import {
  validateExpectedRevision,
  requireCampaignRevision,
} from './campaign-command-utils';

export interface CampaignLifecycleDependencies extends CampaignCommandDependencies {
  readonly workspaceSelection: WorkspaceSelectionRepositoryPort;
}

interface LifecycleOperation {
  readonly eventType: CampaignLifecycleEventType;

  readonly transition: (
    campaign: Campaign,
    timestamp: Timestamp,
  ) => Result<Campaign>;
}

const OPERATIONS = {
  'campaign.activate': {
    eventType: 'campaign.activated',
    transition: activateCampaign,
  },
  'campaign.pause': {
    eventType: 'campaign.paused',
    transition: pauseCampaign,
  },
  'campaign.complete': {
    eventType: 'campaign.completed',
    transition: completeCampaign,
  },
  'campaign.archive': {
    eventType: 'campaign.archived',
    transition: archiveCampaign,
  },
  'campaign.restore': {
    eventType: 'campaign.restored',
    transition: restoreCampaign,
  },
} as const satisfies Record<
  CampaignLifecycleCommand['type'],
  LifecycleOperation
>;

export class CampaignLifecycleHandler implements CommandHandler<
  CampaignLifecycleCommand,
  Campaign
> {
  constructor(private readonly dependencies: CampaignLifecycleDependencies) {}

  async execute(
    command: CampaignLifecycleCommand,
    context: ExecutionContext,
  ): Promise<ApplicationResult<Campaign>> {
    const deps = this.dependencies;
    const { campaignId, expectedRevision } = command.payload;

    if (!Object.hasOwn(OPERATIONS, command.type)) {
      return applicationFailure(
        createApplicationError(
          'VALIDATION_ERROR',
          'Unknown campaign lifecycle command.',
        ),
      );
    }

    const operation = OPERATIONS[command.type];

    const validation = validateExpectedRevision(expectedRevision);

    if (!validation.ok) {
      return validation;
    }

    return deps.transaction.run(async () => {
      const stored = await deps.campaigns.getById(campaignId);

      if (!stored.ok) {
        return stored;
      }

      const previous = stored.value;

      const revision = requireCampaignRevision(previous, expectedRevision);

      if (!revision.ok) {
        return revision;
      }

      const transitioned = fromDomainResult(
        operation.transition(previous, deps.clock.now()),
      );

      if (!transitioned.ok) {
        return transitioned;
      }

      const campaign = transitioned.value;

      const payload: CampaignLifecyclePayload = {
        previousStatus: previous.status,
        status: campaign.status,
        previousRevision: previous.revision,
        revision: campaign.revision,
      };

      const event = deps.eventFactory.create(
        operation.eventType,
        payload,
        withCampaignContext(context, campaign.id),
      );

      if (!event.ok) {
        return event;
      }

      const saved = await deps.campaigns.update(campaign, expectedRevision);

      if (!saved.ok) {
        return saved;
      }

      if (campaign.status === 'archived') {
        const selected = await deps.workspaceSelection.getSelectedCampaignId();

        if (!selected.ok) {
          return selected;
        }

        if (selected.value === campaign.id) {
          const cleared =
            await deps.workspaceSelection.clearSelectedCampaignId();

          if (!cleared.ok) {
            return cleared;
          }
        }
      }

      const appended = await deps.campaignEvents.append(event.value);

      if (!appended.ok) {
        return appended;
      }

      return applicationSuccess(campaign);
    });
  }
}
