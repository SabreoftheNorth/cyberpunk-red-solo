import { updateCampaign } from '@domain/campaign';
import type { Campaign } from '@domain/campaign';

import {
  applicationSuccess,
  fromDomainResult,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { withCampaignContext } from '@application/shared/execution-context';
import type { ExecutionContext } from '@application/shared/execution-context';

import type { CampaignUpdatedPayload } from '@application/events/campaign-events';

import type { CommandHandler } from './command';
import type { UpdateCampaignCommand } from './campaign.commands';
import type { CampaignCommandDependencies } from './campaign-command-dependencies';

import {
  validateExpectedRevision,
  requireCampaignRevision,
  getChangedCampaignFields,
} from './campaign-command-utils';

export class UpdateCampaignHandler implements CommandHandler<
  UpdateCampaignCommand,
  Campaign
> {
  constructor(private readonly dependencies: CampaignCommandDependencies) {}

  async execute(
    command: UpdateCampaignCommand,
    context: ExecutionContext,
  ): Promise<ApplicationResult<Campaign>> {
    const deps = this.dependencies;
    const { campaignId, expectedRevision, changes } = command.payload;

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

      const updated = fromDomainResult(
        updateCampaign(previous, changes, deps.clock.now()),
      );

      if (!updated.ok) {
        return updated;
      }

      const campaign = updated.value;

      const payload: CampaignUpdatedPayload = {
        previousRevision: previous.revision,
        revision: campaign.revision,
        changedFields: getChangedCampaignFields(previous, campaign),
      };

      const event = deps.eventFactory.create(
        'campaign.updated',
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

      const appended = await deps.campaignEvents.append(event.value);

      if (!appended.ok) {
        return appended;
      }

      return applicationSuccess(campaign);
    });
  }
}
