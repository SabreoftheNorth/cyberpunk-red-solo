import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createCampaign } from '@domain/campaign';
import { createParticipant } from '@domain/campaign/participants';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';
import { registerVersion1 } from '@infrastructure/persistence/migrations/version-1';
import { registerVersion2 } from '@infrastructure/persistence/migrations/version-2';
import { registerVersion3 } from '@infrastructure/persistence/migrations/version-3';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

let name: string;
let connections: Dexie[];

beforeEach(() => {
  name = `chapter-migration-${crypto.randomUUID()}`;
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
  registerVersion3(database);

  await database.open();

  return database;
}

async function openCurrent() {
  const database = new SoloDatabase(name);

  connections.push(database);

  await database.open();

  return database;
}

describe('Chapter database migration', () => {
  it('upgrades version three to the current database version', async () => {
    const legacy = await openLegacy();

    expect(legacy.verno).toBe(3);

    legacy.close();

    const current = await openCurrent();

    expect(current.verno).toBe(12);
    expect(await current.chapters.count()).toBe(0);
  });

  it('preserves every existing record type', async () => {
    const legacy = await openLegacy();
    const ids = new SequentialIdGenerator();
    const clock = new FixedClock();

    const created = createCampaign(
      ids.generate('campaign'),
      { name: 'Legacy campaign', approach: 'authored' },
      clock.now(),
    );

    if (!created.ok) throw new Error(created.error.message);

    const campaign = created.value;

    const joined = createParticipant(
      ids.generate('participant'),
      campaign.id,
      {
        name: 'Legacy participant',
        participationType: 'protagonist',
      },
      clock.now(),
    );

    if (!joined.ok) throw new Error(joined.error.message);

    const participant = joined.value;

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
      payload: { name: campaign.name },
    };

    await legacy.table('campaigns').add(campaign);
    await legacy.table('participants').add(participant);
    await legacy.table('metadata').add(metadata);
    await legacy.table('campaignEvents').add(event);

    legacy.close();

    const current = await openCurrent();

    expect(await current.campaigns.toArray()).toEqual([campaign]);
    expect(await current.participants.toArray()).toEqual([participant]);
    expect(await current.metadata.toArray()).toEqual([metadata]);
    expect(await current.campaignEvents.toArray()).toEqual([event]);
    expect(await current.chapters.count()).toBe(0);
  });

  it('preserves all existing indexes', async () => {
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

  it('registers chapter ordering indexes', async () => {
    const current = await openCurrent();

    expect(current.chapters.schema.primKey.name).toBe('id');

    expect(
      current.chapters.schema.indexes.map((index) => index.name).sort(),
    ).toEqual([
      '[campaignId+position]',
      'campaignId',
      'createdAt',
      'position',
      'status',
      'updatedAt',
    ]);
  });
});
