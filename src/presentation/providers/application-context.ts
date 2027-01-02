import type {
  DraftService,
  ChartService,
  acceptMission,
  prepareGeneration,
  availability,
  Scope,
  Acceptance,
  GenerationRequest,
} from '@application/preparation';
import type { ExecutionContext } from '@application/shared/execution-context';
import type { IdGeneratorPort } from '@application/ports/id-generator.port';
import { createContext } from 'react';
import type { NarrativeWorkspaceService } from '@application/campaign/workspace/narrative-workspace';

import type { CampaignServices } from '@application/campaign/create-campaign-services';
import type { ExecutionContextFactory } from '@application/shared/execution-context-factory';

import type { ParticipantServices } from '@application/campaign/participants/create-participant-services';

import type { ChapterServices } from '@application/campaign/chapters/create-chapter-services';
import type { MissionServices } from '@application/campaign/missions/create-mission-services';
import type { SceneServices } from '@application/campaign/scenes/create-scene-services';
import type { ObjectiveServices } from '@application/campaign/objectives/create-objective-services';

import type { SessionServices } from '@application/campaign/sessions/create-session-services';
import type { GameplayService } from '@application/gameplay/gameplay-service';
import type { ContentLibrary } from '@application/tables/content-library.port';
import type { ContentPersistence } from '@application/tables/content-persistence.port';
import type { TableService } from '@application/tables/table-service';
import type { OpenQuestionService } from '@application/oracle/open-question-service';
export interface PresentationDependencies {
  readonly ids?: IdGeneratorPort;
  readonly preparationServices?: {
    drafts: DraftService;
    charts: ChartService;
    accept: (
      request: Acceptance,
      context: ExecutionContext,
    ) => ReturnType<typeof acceptMission>;
    generate: (
      scope: Scope,
      request: GenerationRequest,
    ) => ReturnType<typeof prepareGeneration>;
    availability: (
      choice: Parameters<typeof availability>[1],
    ) => ReturnType<typeof availability>;
  };
  readonly tableLibrary?: ContentLibrary;
  readonly contentPersistence?: ContentPersistence;
  readonly tableService?: TableService;
  readonly openQuestions?: OpenQuestionService;
  readonly gameplay?: GameplayService;
  readonly narrativeWorkspace: NarrativeWorkspaceService;
  readonly sessionServices: SessionServices;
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
