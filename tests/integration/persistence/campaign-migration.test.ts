import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createCampaign } from '@domain/campaign';

import { parseCampaignId, parseTimestamp } from '@domain/shared';

import { DATABASE_VERSION } from '@infrastructure/persistence/database/database-config';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';

import { registerVersion1 } from '@infrastructure/persistence/migrations/version-1';

let databaseName: string;
let connections: Dexie[];

beforeEach(() => {
  databaseName = `campaign-migration-${crypto.randomUUID()}`;
  connections = [];
});

afterEach(async () => {
  for (const database of connections) {
    database.close();
  }

  await Dexie.delete(databaseName);
});

async function openLegacyDatabase() {
  const database = new Dexie(databaseName);

  connections.push(database);
  registerVersion1(database);

  await database.open();

  return database;
}

async function openCurrentDatabase() {
  const database = new SoloDatabase(databaseName);

  connections.push(database);

  await database.open();

  return database;
}

function createFixture() {
  const id = parseCampaignId('550e8400-e29b-41d4-a716-446655440000');

  const timestamp = parseTimestamp('2026-01-01T00:00:00.000Z');

  if (!id.ok || !timestamp.ok) {
    throw new Error('Invalid migration fixture.');
  }

  const result = createCampaign(
    id.value,
    {
      name: 'Migration Test Campaign',
      approach: 'hybrid',
    },
    timestamp.value,
  );

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

describe('Campaign database migration', () => {
  it('declares database version twelve', () => {
    expect(DATABASE_VERSION).toBe(12);
  });

  it('creates all required tables in a fresh database', async () => {
    const database = await openCurrentDatabase();

    expect(database.verno).toBe(12);

    expect(database.tables.map((table) => table.name).sort()).toEqual([
      'beatCharts',
      'campaignEvents',
      'campaigns',
      'chapters',
      'contentPacks',
      'metadata',
      'missionDrafts',
      'missionPreparations',
      'missions',
      'objectives',
      'participants',
      'rollHistory',
      'scenes',
      'sessions',
    ]);
  });

  it('upgrades an existing version one database', async () => {
    const legacy = await openLegacyDatabase();

    expect(legacy.verno).toBe(1);

    legacy.close();

    const database = await openCurrentDatabase();

    expect(database.verno).toBe(12);
    expect(await database.campaigns.count()).toBe(0);
  });

  it('preserves existing metadata records', async () => {
    const legacy = await openLegacyDatabase();

    const record = {
      key: 'example-preference',
      value: 'example-value',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };

    await legacy.table('metadata').add(record);

    legacy.close();

    const database = await openCurrentDatabase();

    expect(await database.metadata.get(record.key)).toEqual(record);
  });

  it('preserves existing campaign events', async () => {
    const legacy = await openLegacyDatabase();

    const campaign = createFixture();

    const event = {
      id: '550e8400-e29b-41d4-a716-446655440001',
      schemaVersion: 1,
      type: 'example.created',
      campaignId: campaign.id,
      operationId: '550e8400-e29b-41d4-a716-446655440002',
      occurredAt: campaign.createdAt,
      payload: {
        name: 'Legacy event',
      },
    };

    await legacy.table('campaignEvents').add(event);

    legacy.close();

    const database = await openCurrentDatabase();

    expect(await database.campaignEvents.toArray()).toEqual([event]);

    expect(await database.campaigns.count()).toBe(0);
  });

  it('preserves the existing campaign event indexes', async () => {
    const legacy = await openLegacyDatabase();

    const indexes = legacy
      .table('campaignEvents')
      .schema.indexes.map((index) => index.name)
      .sort();

    legacy.close();

    const database = await openCurrentDatabase();

    expect(
      database.campaignEvents.schema.indexes.map((index) => index.name).sort(),
    ).toEqual(indexes);
  });

  it('registers the campaign primary key', async () => {
    const database = await openCurrentDatabase();

    expect(database.campaigns.schema.primKey.name).toBe('id');
  });

  it('registers the required campaign indexes', async () => {
    const database = await openCurrentDatabase();

    expect(
      database.campaigns.schema.indexes.map((index) => index.name).sort(),
    ).toEqual(['approach', 'createdAt', 'status', 'updatedAt']);
  });

  it('supports storing campaigns after migration', async () => {
    const legacy = await openLegacyDatabase();

    legacy.close();

    const database = await openCurrentDatabase();

    const campaign = createFixture();

    await database.campaigns.add(campaign);

    expect(await database.campaigns.get(campaign.id)).toEqual(campaign);
  });

  it('preserves campaigns across database reopening', async () => {
    const database = await openCurrentDatabase();

    const campaign = createFixture();

    await database.campaigns.add(campaign);

    database.close();

    const reopened = await openCurrentDatabase();

    expect(await reopened.campaigns.get(campaign.id)).toEqual(campaign);

    expect(reopened.verno).toBe(12);
  });

  it('supports querying campaigns by indexed status', async () => {
    const database = await openCurrentDatabase();

    const campaign = createFixture();

    await database.campaigns.add(campaign);

    expect(
      await database.campaigns.where('status').equals('draft').toArray(),
    ).toEqual([campaign]);
  });

  it('does not recreate records when reopening version three', async () => {
    const database = await openCurrentDatabase();

    await database.campaigns.add(createFixture());

    database.close();

    const reopened = await openCurrentDatabase();

    expect(await reopened.campaigns.count()).toBe(1);
  });
});
