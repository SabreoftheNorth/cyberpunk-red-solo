import { createContext } from 'react';

import type { CampaignServices } from '@application/campaign/create-campaign-services';
import type { ExecutionContextFactory } from '@application/shared/execution-context-factory';

import type { ParticipantServices } from '@application/campaign/participants/create-participant-services';

import type { ChapterServices } from '@application/campaign/chapters/create-chapter-services';

export interface PresentationDependencies {
  readonly chapterServices: ChapterServices;
  readonly participantServices: ParticipantServices;
  readonly campaignServices: CampaignServices;
  readonly executionContexts: Pick<ExecutionContextFactory, 'create'>;
}

export const ApplicationContext =
  createContext<PresentationDependencies | null>(null);
