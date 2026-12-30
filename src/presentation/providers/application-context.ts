import { createContext } from 'react';

import type { CampaignServices } from '@application/campaign/create-campaign-services';
import type { ExecutionContextFactory } from '@application/shared/execution-context-factory';

export interface PresentationDependencies {
  readonly campaignServices: CampaignServices;
  readonly executionContexts: Pick<ExecutionContextFactory, 'create'>;
}

export const ApplicationContext =
  createContext<PresentationDependencies | null>(null);
