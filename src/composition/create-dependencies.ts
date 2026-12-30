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

import { createParticipantServices } from '@application/campaign/participants/create-participant-services';
import { createChapterServices } from '@application/campaign/chapters/create-chapter-services';

export function createDependencies(databaseName?: string) {
  const clock = new SystemClock();
  const ids = new UuidGenerator();

  const random = new CryptoRandomSource();

  const database = new SoloDatabase(databaseName);

  const transaction = new DexieTransaction(database);

  const campaigns = new DexieCampaignRepository(database);

  const participants = new DexieParticipantRepository(database);
  const chapters = new DexieChapterRepository(database);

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

  return {
    participants,
    participantServices,
    chapters,
    chapterServices,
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
}

export type ApplicationDependencies = ReturnType<typeof createDependencies>;
