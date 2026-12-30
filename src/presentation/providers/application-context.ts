import { createContext } from 'react';

import type { CampaignServices } from '@application/campaign/create-campaign-services';
import type { ExecutionContextFactory } from '@application/shared/execution-context-factory';

import type { ParticipantServices } from '@application/campaign/participants/create-participant-services';

import type { ChapterServices } from '@application/campaign/chapters/create-chapter-services';
import type { MissionServices } from '@application/campaign/missions/create-mission-services';
import type { SceneServices } from '@application/campaign/scenes/create-scene-services';
import type { ObjectiveServices } from '@application/campaign/objectives/create-objective-services';

export interface PresentationDependencies {
  readonly chapterServices: ChapterServices;
  readonly missionServices: MissionServices;
  readonly sceneServices: SceneServices;
  readonly objectiveServices: ObjectiveServices;
  readonly participantServices: ParticipantServices;
  readonly campaignServices: CampaignServices;
  readonly executionContexts: Pick<ExecutionContextFactory, 'create'>;
}

export const ApplicationContext =
  createContext<PresentationDependencies | null>(null);
