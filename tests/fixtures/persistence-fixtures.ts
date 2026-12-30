import 'fake-indexeddb/auto';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';

import { CampaignEventFactory } from '@application/events/campaign-event-factory';

import { ExecutionContextFactory } from '@application/shared/execution-context-factory';

import { FixedClock, SequentialIdGenerator } from './application-dependencies';

let databaseSequence = 0;

export function createTestDatabase() {
  databaseSequence += 1;

  return new SoloDatabase(
    `solo-test-${crypto.randomUUID()}-${databaseSequence}`,
  );
}

export function createEventFixture() {
  const clock = new FixedClock();
  const ids = new SequentialIdGenerator();

  const contexts = new ExecutionContextFactory({
    clock,
    ids,
  });

  const events = new CampaignEventFactory({
    clock,
    ids,
  });

  const campaignId = ids.generate('campaign');

  const context = contexts.createForCampaign(campaignId);

  function createEvent(name = 'Example') {
    const result = events.create('example.created', { name }, context);

    if (!result.ok) {
      throw new Error(result.error.message);
    }

    return result.value;
  }

  return {
    clock,
    ids,
    campaignId,
    context,
    contexts,
    events,
    createEvent,
  };
}
