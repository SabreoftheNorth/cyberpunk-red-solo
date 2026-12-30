import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';

import type { ApplicationDependencies } from '@composition/create-dependencies';

import { openDatabase } from '@infrastructure/persistence/database/database-lifecycle';

import { isValidEntityId, isValidTimestamp } from '@domain/shared/index';

import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

let dependencies: ApplicationDependencies;

beforeEach(async () => {
  dependencies = createDependencies(`foundation-test-${crypto.randomUUID()}`);

  const result = await openDatabase(dependencies.database);

  if (!result.ok) {
    throw new Error(result.error.message);
  }
});

afterEach(async () => {
  dependencies.database.close();
  await dependencies.database.delete();
});

function createFixtureEvent(name = 'Integration example') {
  const campaignId = dependencies.ids.generate('campaign');

  const context = dependencies.executionContexts.createForCampaign(campaignId);

  const result = dependencies.eventFactory.create(
    'example.created',
    { name },
    context,
  );

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return {
    campaignId,
    context,
    event: result.value,
  };
}

describe('Production dependency composition', () => {
  it('opens an isolated database', () => {
    expect(dependencies.database.isOpen()).toBe(true);

    expect(dependencies.database.name).toMatch(/^foundation-test-/);
  });

  it('creates valid production timestamps', () => {
    expect(isValidTimestamp(dependencies.clock.now())).toBe(true);
  });

  it('creates valid production identifiers', () => {
    expect(isValidEntityId(dependencies.ids.generate('campaign'))).toBe(true);
  });

  it('generates distinct identifiers', () => {
    expect(dependencies.ids.generate('campaign')).not.toBe(
      dependencies.ids.generate('campaign'),
    );
  });

  it('provides bounded random integers', () => {
    for (let index = 0; index < 100; index++) {
      const value = dependencies.random.nextInteger(1, 10);

      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(10);
    }
  });

  it('creates campaign execution contexts', () => {
    const campaignId = dependencies.ids.generate('campaign');

    const context =
      dependencies.executionContexts.createForCampaign(campaignId);

    expect(context.campaignId).toBe(campaignId);

    expect(isValidEntityId(context.operationId)).toBe(true);

    expect(isValidTimestamp(context.requestedAt)).toBe(true);
  });

  it('creates correctly correlated events', () => {
    const { campaignId, context, event } = createFixtureEvent();

    expect(event.campaignId).toBe(campaignId);

    expect(event.operationId).toBe(context.operationId);

    expect(event.type).toBe('example.created');
    expect(event.schemaVersion).toBe(1);
  });

  it('persists events through the application port', async () => {
    const { campaignId, event } = createFixtureEvent();

    const appended = await dependencies.campaignEvents.append(event);

    expect(appended.ok).toBe(true);

    const listed = await dependencies.campaignEvents.listByCampaign(campaignId);

    expect(listed).toEqual(applicationSuccess([event]));
  });

  it('commits repository operations through the transaction port', async () => {
    const { campaignId, event } = createFixtureEvent();

    const result = await dependencies.transaction.run(async () => {
      const appended = await dependencies.campaignEvents.append(event);

      if (!appended.ok) {
        return appended;
      }

      return applicationSuccess(undefined);
    });

    expect(result.ok).toBe(true);

    expect(
      await dependencies.campaignEvents.listByCampaign(campaignId),
    ).toEqual(applicationSuccess([event]));
  });

  it('rolls back repository operations after an application failure', async () => {
    const { campaignId, event } = createFixtureEvent();

    const expectedError = createApplicationError(
      'CANCELLED',
      'Integration rollback.',
    );

    const result = await dependencies.transaction.run(async () => {
      const appended = await dependencies.campaignEvents.append(event);

      if (!appended.ok) {
        return appended;
      }

      return applicationFailure(expectedError);
    });

    expect(result).toEqual(applicationFailure(expectedError));

    expect(
      await dependencies.campaignEvents.listByCampaign(campaignId),
    ).toEqual(applicationSuccess([]));
  });

  it('retains committed records after reopening', async () => {
    const { campaignId, event } = createFixtureEvent();

    expect((await dependencies.campaignEvents.append(event)).ok).toBe(true);

    dependencies.database.close();

    expect((await openDatabase(dependencies.database)).ok).toBe(true);

    expect(
      await dependencies.campaignEvents.listByCampaign(campaignId),
    ).toEqual(applicationSuccess([event]));
  });

  it('isolates separate campaign contexts', async () => {
    const first = createFixtureEvent('First');

    const second = createFixtureEvent('Second');

    await dependencies.campaignEvents.append(first.event);

    await dependencies.campaignEvents.append(second.event);

    expect(
      await dependencies.campaignEvents.listByCampaign(first.campaignId),
    ).toEqual(applicationSuccess([first.event]));

    expect(
      await dependencies.campaignEvents.listByCampaign(second.campaignId),
    ).toEqual(applicationSuccess([second.event]));
  });
});
