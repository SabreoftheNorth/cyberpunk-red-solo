import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  createTestDatabase,
  createEventFixture,
} from '../../fixtures/persistence-fixtures';

import { DexieTransaction } from '@infrastructure/persistence/database/dexie-transaction';

import { DexieCampaignEventRepository } from '@infrastructure/persistence/repositories/dexie-campaign-event-repository';

import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import type { SoloDatabase } from '@infrastructure/persistence/database/solo-database';

let database: SoloDatabase;

let transaction: DexieTransaction;

let repository: DexieCampaignEventRepository;

beforeEach(async () => {
  database = createTestDatabase();

  await database.open();

  transaction = new DexieTransaction(database);

  repository = new DexieCampaignEventRepository(database);
});

afterEach(async () => {
  database.close();

  await database.delete();
});

describe('Database transactions', () => {
  it('commits successful operations', async () => {
    const event = createEventFixture().createEvent();

    const result = await transaction.run(() => repository.append(event));

    expect(result.ok).toBe(true);

    expect(await database.campaignEvents.count()).toBe(1);
  });

  it('preserves successful return values', async () => {
    expect(await transaction.run(async () => applicationSuccess(42))).toEqual({
      ok: true,
      value: 42,
    });
  });

  it('rolls back failed application results', async () => {
    const event = createEventFixture().createEvent();

    const error = createApplicationError('CONFLICT', 'Example conflict.');

    const result = await transaction.run(async () => {
      const appended = await repository.append(event);

      if (!appended.ok) {
        return appended;
      }

      return applicationFailure(error);
    });

    expect(result).toEqual(applicationFailure(error));

    expect(await database.campaignEvents.count()).toBe(0);
  });

  it('rolls back thrown exceptions', async () => {
    const event = createEventFixture().createEvent();

    const result = await transaction.run(async () => {
      await database.campaignEvents.add(event);

      throw new Error('Example failure.');
    });

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: 'PERSISTENCE_ERROR',
      },
    });

    expect(await database.campaignEvents.count()).toBe(0);
  });

  it('rolls back writes across multiple tables', async () => {
    const fixture = createEventFixture();

    const event = fixture.createEvent();

    const result = await transaction.run(async () => {
      await database.metadata.add({
        key: 'example',
        value: 'value',
        updatedAt: fixture.clock.now(),
      });

      await database.campaignEvents.add(event);

      return applicationFailure(
        createApplicationError('CONFLICT', 'Rollback all changes.'),
      );
    });

    expect(result.ok).toBe(false);

    expect(await database.metadata.count()).toBe(0);

    expect(await database.campaignEvents.count()).toBe(0);
  });

  it('commits writes across multiple tables', async () => {
    const fixture = createEventFixture();

    const event = fixture.createEvent();

    const result = await transaction.run(async () => {
      await database.metadata.add({
        key: 'example',
        value: 'value',
        updatedAt: fixture.clock.now(),
      });

      return repository.append(event);
    });

    expect(result.ok).toBe(true);

    expect(await database.metadata.count()).toBe(1);

    expect(await database.campaignEvents.count()).toBe(1);
  });

  it('rolls back earlier writes after a duplicate event', async () => {
    const fixture = createEventFixture();

    const existing = fixture.createEvent();
    const additional = fixture.createEvent();

    await repository.append(existing);

    const result = await transaction.run(async () => {
      const first = await repository.append(additional);

      if (!first.ok) {
        return first;
      }

      return repository.append(existing);
    });

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: 'CONFLICT',
      },
    });

    expect(await database.campaignEvents.toArray()).toEqual([existing]);
  });

  it('supports new transactions after rollback', async () => {
    await transaction.run(async () =>
      applicationFailure(
        createApplicationError('CONFLICT', 'Example failure.'),
      ),
    );

    const event = createEventFixture().createEvent();

    expect((await transaction.run(() => repository.append(event))).ok).toBe(
      true,
    );

    expect(await database.campaignEvents.count()).toBe(1);
  });
});
