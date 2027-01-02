import { DexiePreparationRepository } from '@infrastructure/persistence/repositories/dexie-preparation-repository';
import {
  DraftService,
  ChartService,
  acceptMission,
  prepareGeneration,
  availability,
} from '@application/preparation';
import type {
  Acceptance,
  GenerationRequest,
  Scope,
  TableChoice,
} from '@application/preparation';
import type { ExecutionContext } from '@application/shared/execution-context';
import { PersistentContentPacks } from '@infrastructure/content/persistent-content-packs';
import { TableLibrary } from '@infrastructure/content/table-library';
import { OpenQuestionService } from '@application/oracle/open-question-service';
import { TableService } from '@application/tables/table-service';
import { NarrativeWorkspaceService } from '@application/campaign/workspace/narrative-workspace';
import { DexieNarrativeSelectionRepository } from '@infrastructure/persistence/repositories/dexie-narrative-selection-repository';
import { ExecutionContextFactory } from '@application/shared/execution-context-factory';

import { CampaignEventFactory } from '@application/events/campaign-event-factory';

import { SystemClock } from '@infrastructure/system/system-clock';

import { UuidGenerator } from '@infrastructure/system/uuid-generator';

import { CryptoRandomSource } from '@infrastructure/randomness/crypto-random-source';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';

import { DexieTransaction } from '@infrastructure/persistence/database/dexie-transaction';

import { DexieCampaignRepository } from '@infrastructure/persistence/repositories/dexie-campaign-repository';

import { DexieCampaignEventRepository } from '@infrastructure/persistence/repositories/dexie-campaign-event-repository';

import { createCampaignServices } from '@application/campaign/create-campaign-services';

import { DexieWorkspaceSelectionRepository } from '@infrastructure/persistence/repositories/dexie-workspace-selection-repository';

import { DexieParticipantRepository } from '@infrastructure/persistence/repositories/dexie-participant-repository';
import { DexieChapterRepository } from '@infrastructure/persistence/repositories/dexie-chapter-repository';
import { DexieMissionRepository } from '@infrastructure/persistence/repositories/dexie-mission-repository';
import { DexieObjectiveRepository } from '@infrastructure/persistence/repositories/dexie-objective-repository';
import { DexieSceneRepository } from '@infrastructure/persistence/repositories/dexie-scene-repository';

import { createParticipantServices } from '@application/campaign/participants/create-participant-services';
import { createChapterServices } from '@application/campaign/chapters/create-chapter-services';
import { createMissionServices } from '@application/campaign/missions/create-mission-services';
import { createObjectiveServices } from '@application/campaign/objectives/create-objective-services';
import { createSceneServices } from '@application/campaign/scenes/create-scene-services';

import { DexieSessionRepository } from '@infrastructure/persistence/repositories/dexie-session-repository';
import { createSessionServices } from '@application/campaign/sessions/create-session-services';

import { DiceService } from '@application/dice/dice-service';
import { CheckService } from '@application/checks/check-service';
import { ClosedQuestionService } from '@application/oracle/closed-question-service';
import { GameplayService } from '@application/gameplay/gameplay-service';
import { DexieRollHistoryRepository } from '@infrastructure/persistence/repositories/dexie-roll-history-repository';
export function createDependencies(databaseName?: string) {
  const clock = new SystemClock();
  const ids = new UuidGenerator();

  const random = new CryptoRandomSource();

  const database = new SoloDatabase(databaseName);

  const transaction = new DexieTransaction(database);

  const campaigns = new DexieCampaignRepository(database);

  const participants = new DexieParticipantRepository(database);
  const chapters = new DexieChapterRepository(database);
  const missions = new DexieMissionRepository(database);
  const objectives = new DexieObjectiveRepository(database);
  const scenes = new DexieSceneRepository(database);

  const sessions = new DexieSessionRepository(database);
  const campaignEvents = new DexieCampaignEventRepository(database);

  const executionContexts = new ExecutionContextFactory({
    clock,
    ids,
  });

  const eventFactory = new CampaignEventFactory({
    clock,
    ids,
  });

  const workspaceSelection = new DexieWorkspaceSelectionRepository(database);

  const campaignServices = createCampaignServices({
    clock,
    ids,
    transaction,
    campaigns,
    campaignEvents,
    eventFactory,
    workspaceSelection,
  });

  const participantServices = createParticipantServices({
    clock,
    ids,
    transaction,
    campaigns,
    participants,
    campaignEvents,
    eventFactory,
  });
  const chapterServices = createChapterServices({
    clock,
    ids,
    transaction,
    campaigns,
    chapters,
    campaignEvents,
    eventFactory,
  });

  const missionServices = createMissionServices({
    clock,
    ids,
    transaction,
    campaigns,
    missions,
    campaignEvents,
    eventFactory,
  });

  const objectiveServices = createObjectiveServices({
    clock,
    ids,
    transaction,
    campaigns,
    objectives,
    campaignEvents,
    eventFactory,
  });

  const sceneServices = createSceneServices({
    clock,
    ids,
    transaction,
    campaigns,
    scenes,
    campaignEvents,
    eventFactory,
  });

  const sessionServices = createSessionServices({
    clock,
    ids,
    transaction,
    campaigns,
    sessions,
    campaignEvents,
    eventFactory,
  });
  const narrativeSelection = new DexieNarrativeSelectionRepository(database);
  const narrativeWorkspace = new NarrativeWorkspaceService({
    campaigns,
    chapters,
    missions,
    scenes,
    sessions,
    transaction,
    clock,
    narrativeSelection,
  });
  const dice = new DiceService(random);
  const tableLibrary = new TableLibrary();
  const contentPersistence = new PersistentContentPacks(database, tableLibrary);
  const tableService = new TableService(dice);
  const openQuestions = new OpenQuestionService(tableLibrary, tableService);
  const gameplay = new GameplayService(
    dice,
    new CheckService(dice),
    new ClosedQuestionService(dice),
    new DexieRollHistoryRepository(database),
    clock,
    ids,
  );
  const dependencies = {
    preparationStore: new DexiePreparationRepository(database),
    gameplay,
    tableLibrary,
    contentPersistence,
    tableService,
    openQuestions,
    narrativeSelection,
    narrativeWorkspace,
    sessions,
    sessionServices,
    participants,
    participantServices,
    chapters,
    chapterServices,
    missions,
    missionServices,
    objectives,
    objectiveServices,
    scenes,
    sceneServices,
    workspaceSelection,
    campaignServices,
    clock,
    ids,
    random,
    database,
    transaction,
    campaigns,
    campaignEvents,
    executionContexts,
    eventFactory,
  };
  const preparationServices = {
    drafts: new DraftService(dependencies),
    charts: new ChartService(dependencies),
    availability: (choice: TableChoice) => availability(tableLibrary, choice),
    generate: (scope: Scope, request: GenerationRequest) =>
      prepareGeneration(dependencies, scope, request),
    accept: (request: Acceptance, context: ExecutionContext) =>
      acceptMission(dependencies, request, context),
  };
  return { ...dependencies, preparationServices };
}

export type ApplicationDependencies = ReturnType<typeof createDependencies>;
