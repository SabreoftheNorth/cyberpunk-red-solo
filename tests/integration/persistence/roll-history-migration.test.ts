import { createScene } from '@domain/narrative/scenes';
import { registerVersion7 } from '@infrastructure/persistence/migrations/version-7';
import { createObjective } from '@domain/narrative/objectives';
import { registerVersion6 } from '@infrastructure/persistence/migrations/version-6';
import 'fake-indexeddb/auto';

import Dexie from 'dexie';
import { registerVersion8 } from '@infrastructure/persistence/migrations/version-8';
import { createSession } from '@domain/narrative/sessions';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createCampaign } from '@domain/campaign';
import { createParticipant } from '@domain/campaign/participants';
import { createChapter } from '@domain/narrative/chapters';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';
import { registerVersion1 } from '@infrastructure/persistence/migrations/version-1';
import { registerVersion2 } from '@infrastructure/persistence/migrations/version-2';
import { registerVersion3 } from '@infrastructure/persistence/migrations/version-3';
import { registerVersion4 } from '@infrastructure/persistence/migrations/version-4';
import { registerVersion5 } from '@infrastructure/persistence/migrations/version-5';
import { createMission } from '@domain/narrative/missions';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

let name: string;
let connections: Dexie[];

beforeEach(() => {
  name = `roll-history-migration-${crypto.randomUUID()}`;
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
  registerVersion4(database);
  registerVersion5(database);
  registerVersion6(database);
  registerVersion7(database);
  registerVersion8(database);

  await database.open();

  return database;
}

async function openCurrent() {
  const database = new SoloDatabase(name);

  connections.push(database);

  await database.open();

  return database;
}

describe('Roll history database migration', () => {
  it('upgrades version eight to version eleven', async () => {
    const legacy = await openLegacy();

    expect(legacy.verno).toBe(8);

    legacy.close();

    const current = await openCurrent();

    expect(current.verno).toBe(11);
    expect(await current.rollHistory.count()).toBe(0);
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

    const organized = createChapter(
      ids.generate('chapter'),
      campaign.id,
      { title: 'Legacy chapter', position: 1 },
      clock.now(),
    );

    if (!organized.ok) throw new Error(organized.error.message);

    const chapter = organized.value;

    const createdMission = createMission(
      ids.generate('mission'),
      campaign.id,
      {
        title: 'Legacy mission',
        chapterId: chapter.id,
        position: 1,
        category: 'main',
        origin: 'authored',
      },
      clock.now(),
    );

    if (!createdMission.ok) throw new Error(createdMission.error.message);

    const mission = createdMission.value;

    const createdObjective = createObjective(
      ids.generate('objective'),
      campaign.id,
      {
        missionId: mission.id,
        title: 'Legacy objective',
        position: 1,
      },
      clock.now(),
    );

    if (!createdObjective.ok) {
      throw new Error(createdObjective.error.message);
    }

    const objective = createdObjective.value;
    await legacy.table('objectives').add(objective);

    const scene = createScene(
      ids.generate('scene'),
      campaign.id,
      { title: 'Legacy scene', position: 1 },
      clock.now(),
    );
    if (!scene.ok) throw new Error(scene.error.message);
    await legacy.table('scenes').add(scene.value);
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
    await legacy.table('chapters').add(chapter);
    await legacy.table('missions').add(mission);
    await legacy.table('metadata').add(metadata);
    await legacy.table('campaignEvents').add(event);

    const session = createSession(
      ids.generate('session'),
      campaign.id,
      { title: 'Legacy session', number: 1 },
      clock.now(),
    );
    if (!session.ok) throw new Error(session.error.message);
    await legacy.table('sessions').add(session.value);

    legacy.close();

    const current = await openCurrent();

    expect(await current.campaigns.toArray()).toEqual([campaign]);
    expect(await current.participants.toArray()).toEqual([participant]);
    expect(await current.chapters.toArray()).toEqual([chapter]);
    expect(await current.missions.toArray()).toEqual([mission]);
    expect(await current.scenes.toArray()).toEqual([scene.value]);
    expect(await current.objectives.toArray()).toEqual([objective]);
    expect(await current.metadata.toArray()).toEqual([metadata]);
    expect(await current.campaignEvents.toArray()).toEqual([event]);
    expect(await current.sessions.toArray()).toEqual([session.value]);
    expect(await current.rollHistory.count()).toBe(0);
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

  it('registers roll history indexes', async () => {
    const current = await openCurrent();

    expect(current.rollHistory.schema.primKey.name).toBe('id');
    expect(
      current.rollHistory.schema.indexes.map((index) => index.name).sort(),
    ).toEqual(['campaignId', 'kind', 'occurredAt']);
  });
});
