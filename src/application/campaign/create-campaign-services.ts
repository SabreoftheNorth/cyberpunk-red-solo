import { CreateCampaignHandler } from '@application/commands/create-campaign.handler';
import { UpdateCampaignHandler } from '@application/commands/update-campaign.handler';
import { CampaignLifecycleHandler } from '@application/commands/campaign-lifecycle.handler';

import {
  SelectCampaignHandler,
  ClearCampaignSelectionHandler,
} from '@application/commands/workspace-selection.handler';

import { GetCampaignHandler } from '@application/queries/get-campaign.handler';
import { ListCampaignsHandler } from '@application/queries/list-campaigns.handler';
import { GetSelectedCampaignHandler } from '@application/queries/get-selected-campaign.handler';

import type { CampaignLifecycleDependencies } from '@application/commands/campaign-lifecycle.handler';

export function createCampaignServices(
  dependencies: CampaignLifecycleDependencies,
) {
  return {
    commands: {
      create: new CreateCampaignHandler(dependencies),
      update: new UpdateCampaignHandler(dependencies),
      lifecycle: new CampaignLifecycleHandler(dependencies),
      select: new SelectCampaignHandler(dependencies),
      clearSelection: new ClearCampaignSelectionHandler(dependencies),
    },

    queries: {
      get: new GetCampaignHandler(dependencies.campaigns),
      list: new ListCampaignsHandler(dependencies.campaigns),
      getSelected: new GetSelectedCampaignHandler(dependencies),
    },
  };
}

export type CampaignServices = ReturnType<typeof createCampaignServices>;
