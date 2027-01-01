import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createCampaign } from '@domain/campaign';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';
import { registerVersion1 } from '@infrastructure/persistence/migrations/version-1';
import { registerVersion2 } from '@infrastructure/persistence/migrations/version-2';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

let name: string;
let connections: Dexie[];

beforeEach(() => {
  name = `participant-migration-${crypto.randomUUID()}`;
  connections = [];
});

afterEach(async () => {
  for (const database of connections) {
    database.close();
  }

  await Dexie.delete(name);
});

async function openLegacy() {
  const database = new Dexie(name);

  connections.push(database);

  registerVersion1(database);
  registerVersion2(database);

  await database.open();

  return database;
}

async function openCurrent() {
  const database = new SoloDatabase(name);

  connections.push(database);

  await database.open();

  return database;
}

describe('Participant database migration', () => {
  it('upgrades version two to the current database version', async () => {
    const legacy = await openLegacy();

    expect(legacy.verno).toBe(2);

    legacy.close();

    const current = await openCurrent();

    expect(current.verno).toBe(11);
    expect(await current.participants.count()).toBe(0);
  });

  it('preserves campaigns, events and workspace selection', async () => {
    const legacy = await openLegacy();
    const ids = new SequentialIdGenerator();
    const clock = new FixedClock();

    const result = createCampaign(
      ids.generate('campaign'),
      { name: 'Legacy campaign', approach: 'authored' },
      clock.now(),
    );

    if (!result.ok) throw new Error(result.error.message);

    const campaign = result.value;

    const metadata = {
      key: 'workspace.selected-campaign-id',
      value: campaign.id,
      updatedAt: clock.now(),
    };

    const event = {
      id: ids.generate('campaign-event'),
      campaignId: campaign.id,
      operationId: ids.generate('operation'),
      schemaVersion: 1,
      type: 'campaign.created',
      occurredAt: clock.now(),
      payload: {
        name: campaign.name,
        approach: campaign.approach,
        status: campaign.status,
        revision: campaign.revision,
      },
    };

    await legacy.table('campaigns').add(campaign);
    await legacy.table('metadata').add(metadata);
    await legacy.table('campaignEvents').add(event);

    legacy.close();

    const current = await openCurrent();

    expect(await current.campaigns.toArray()).toEqual([campaign]);
    expect(await current.metadata.toArray()).toEqual([metadata]);
    expect(await current.campaignEvents.toArray()).toEqual([event]);
    expect(await current.participants.count()).toBe(0);
  });

  it('preserves existing table indexes', async () => {
    const legacy = await openLegacy();

    const indexes = legacy.tables.map((table) => ({
      name: table.name,
      primaryKey: table.schema.primKey.name,
      indexes: table.schema.indexes.map((index) => index.name).sort(),
    }));

    legacy.close();

    const current = await openCurrent();

    for (const previous of indexes) {
      const table = current.table(previous.name);

      expect(table.schema.primKey.name).toBe(previous.primaryKey);

      expect(table.schema.indexes.map((index) => index.name).sort()).toEqual(
        previous.indexes,
      );
    }
  });

  it('registers the participant primary key and indexes', async () => {
    const current = await openCurrent();

    expect(current.participants.schema.primKey.name).toBe('id');

    expect(
      current.participants.schema.indexes.map((index) => index.name).sort(),
    ).toEqual([
      '[campaignId+status]',
      'campaignId',
      'createdAt',
      'participationType',
      'status',
      'updatedAt',
    ]);
  });
});
