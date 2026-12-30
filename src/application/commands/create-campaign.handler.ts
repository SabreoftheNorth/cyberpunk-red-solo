import { createCampaign } from '@domain/campaign';
import type { Campaign } from '@domain/campaign';

import {
  applicationSuccess,
  fromDomainResult,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { withCampaignContext } from '@application/shared/execution-context';
import type { ExecutionContext } from '@application/shared/execution-context';

import type { CampaignCreatedPayload } from '@application/events/campaign-events';

import type { CommandHandler } from './command';
import type { CreateCampaignCommand } from './campaign.commands';
import type { CampaignCommandDependencies } from './campaign-command-dependencies';

export class CreateCampaignHandler implements CommandHandler<
  CreateCampaignCommand,
  Campaign
> {
  constructor(private readonly dependencies: CampaignCommandDependencies) {}

  async execute(
    command: CreateCampaignCommand,
    context: ExecutionContext,
  ): Promise<ApplicationResult<Campaign>> {
    const deps = this.dependencies;

    return deps.transaction.run(async () => {
      const created = fromDomainResult(
        createCampaign(
          deps.ids.generate('campaign'),
          command.payload,
          deps.clock.now(),
        ),
      );

      if (!created.ok) {
        return created;
      }

      const campaign = created.value;

      const payload: CampaignCreatedPayload = {
        name: campaign.name,
        approach: campaign.approach,
        status: 'draft',
        revision: campaign.revision,
      };

      const event = deps.eventFactory.create(
        'campaign.created',
        payload,
        withCampaignContext(context, campaign.id),
      );

      if (!event.ok) {
        return event;
      }

      const saved = await deps.campaigns.create(campaign);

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
