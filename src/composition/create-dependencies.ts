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

export function createDependencies(databaseName?: string) {
  const clock = new SystemClock();
  const ids = new UuidGenerator();

  const random = new CryptoRandomSource();

  const database = new SoloDatabase(databaseName);

  const transaction = new DexieTransaction(database);

  const campaigns = new DexieCampaignRepository(database);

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

  return {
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
