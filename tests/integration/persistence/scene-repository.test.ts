import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createCampaign } from '@domain/campaign';
import { createMission } from '@domain/narrative/missions';
import type { MissionId } from '@domain/narrative/missions';

import { createScene, updateScene } from '@domain/narrative/scenes';

import type { Scene, CreateSceneInput } from '@domain/narrative/scenes';

import type { CampaignId } from '@domain/shared';

import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';
import { DexieSceneRepository } from '@infrastructure/persistence/repositories/dexie-scene-repository';
import { DexieTransaction } from '@infrastructure/persistence/database/dexie-transaction';
import { sceneSchema } from '@infrastructure/persistence/schemas/scene.schema';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

let database: SoloDatabase;
let repository: DexieSceneRepository;
let clock: FixedClock;
let ids: SequentialIdGenerator;
let campaignId: CampaignId;
let otherCampaignId: CampaignId;

function scene(
  input: Partial<CreateSceneInput> = {},
  owner = campaignId,
): Scene {
  const result = createScene(
    ids.generate('scene'),
    owner,
    {
      title: 'Example scene',
      position: 1,
      ...input,
    },
    clock.now(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function revise(original: Scene, position = 2): Scene {
  const result = updateScene(original, { position }, clock.now());

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

async function seedCampaign(): Promise<CampaignId> {
  const result = createCampaign(
    ids.generate('campaign'),
    { name: 'Example campaign', approach: 'hybrid' },
    clock.now(),
  );

  if (!result.ok) throw new Error(result.error.message);

  await database.campaigns.add(result.value);

  return result.value.id;
}

beforeEach(async () => {
  database = new SoloDatabase(`scene-repository-${crypto.randomUUID()}`);

  await database.open();

  repository = new DexieSceneRepository(database);
  clock = new FixedClock();
  ids = new SequentialIdGenerator();

  campaignId = await seedCampaign();
  otherCampaignId = await seedCampaign();
});

afterEach(async () => {
  database.close();
  await database.delete();
});

describe('Scene persistence', () => {
  it('validates canonical records and rejects unknown fields', () => {
    const original = scene();

    expect(sceneSchema.safeParse(original).success).toBe(true);

    expect(
      sceneSchema.safeParse({
        ...original,
        unexpected: true,
      }).success,
    ).toBe(false);
  });

  it('persists and retrieves scenes', async () => {
    const original = scene();

    expect((await repository.create(original)).ok).toBe(true);

    expect(await repository.getById(campaignId, original.id)).toEqual({
      ok: true,
      value: original,
    });
  });

  it('returns an empty campaign scene list', async () => {
    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [],
    });
  });

  it('rejects missing parent campaigns', async () => {
    const original = scene({}, ids.generate('campaign'));

    expect(await repository.create(original)).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await database.scenes.count()).toBe(0);
  });

  it('rejects duplicate identifiers', async () => {
    const original = scene();

    expect((await repository.create(original)).ok).toBe(true);

    expect(await repository.create(original)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });
  });

  it('allows duplicate titles and positions', async () => {
    expect((await repository.create(scene())).ok).toBe(true);
    expect((await repository.create(scene())).ok).toBe(true);

    expect(await database.scenes.count()).toBe(2);
  });

  it('rejects invalid initial status and revision', async () => {
    const original = scene();

    expect(
      await repository.create({
        ...original,
        status: 'resolved',
      }),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await repository.create({ ...original, revision: 2 })).toMatchObject(
      {
        ok: false,
        error: { code: 'VALIDATION_ERROR' },
      },
    );
  });

  it('isolates campaign records', async () => {
    const first = scene();
    const second = scene({}, otherCampaignId);

    await repository.create(first);
    await repository.create(second);

    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [first],
    });

    expect(await repository.getById(campaignId, second.id)).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('returns scenes in explicit narrative order', async () => {
    const first = scene({ position: 3 });
    const second = scene({ position: 1 });
    const third = scene({ position: 2 });

    for (const record of [first, third, second]) {
      expect((await repository.create(record)).ok).toBe(true);
    }

    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [second, third, first],
    });
  });

  it('persists reordering without changing identity', async () => {
    const first = scene({ position: 1 });
    const second = scene({ position: 2 });

    await repository.create(first);
    await repository.create(second);

    const updated = revise(first, 3);

    expect((await repository.update(updated, first.revision)).ok).toBe(true);

    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [second, updated],
    });
  });

  it('rejects stale revisions', async () => {
    const original = scene();

    await repository.create(original);

    const first = revise(original, 2);
    const second = revise(original, 3);

    expect((await repository.update(first, 1)).ok).toBe(true);

    expect(await repository.update(second, 1)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await database.scenes.get(original.id)).toEqual(first);
  });

  it('rejects ownership reassignment', async () => {
    const original = scene();

    await repository.create(original);

    expect(
      await repository.update(
        {
          ...revise(original),
          campaignId: otherCampaignId,
        },
        original.revision,
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await database.scenes.get(original.id)).toEqual(original);
  });

  it('rejects invalid expected revisions', async () => {
    const original = scene();

    await repository.create(original);

    for (const revision of [0, -1, 1.5, NaN, Infinity]) {
      expect(await repository.update(revise(original), revision)).toMatchObject(
        {
          ok: false,
          error: { code: 'VALIDATION_ERROR' },
        },
      );
    }
  });

  it('detects corrupted stored records', async () => {
    const original = scene();

    await database.scenes.add({
      ...original,
      position: 0,
    });

    expect(await repository.getById(campaignId, original.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await repository.listByCampaign(campaignId)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('rolls back scene creation when a transaction fails', async () => {
    const original = scene();
    const transaction = new DexieTransaction(database);

    const result = await transaction.run(async () => {
      const created = await repository.create(original);

      if (!created.ok) return created;

      return applicationFailure(
        createApplicationError('UNEXPECTED_ERROR', 'Synthetic rollback'),
      );
    });

    expect(result.ok).toBe(false);
    expect(await database.scenes.count()).toBe(0);
  });

  it('preserves records after reopening the database', async () => {
    const original = scene();

    await repository.create(original);

    database.close();
    await database.open();

    expect(await repository.getById(campaignId, original.id)).toEqual({
      ok: true,
      value: original,
    });
  });
});

async function seedMission(owner = campaignId): Promise<MissionId> {
  const result = createMission(
    ids.generate('mission'),
    owner,
    {
      title: 'Example mission',
      position: 1,
      category: 'main',
      origin: 'authored',
    },
    clock.now(),
  );

  if (!result.ok) throw new Error(result.error.message);

  await database.missions.add(result.value);

  return result.value.id;
}

describe('Scene relationship integrity', () => {
  it('persists standalone scenes without mission assignments', async () => {
    const original = scene();

    expect((await repository.create(original)).ok).toBe(true);

    const stored = await database.scenes.get(original.id);

    expect(stored).toEqual(original);
    expect(stored).not.toHaveProperty('missionId');
  });

  it('persists scenes assigned to existing missions', async () => {
    const missionId = await seedMission();
    const original = scene({ missionId });

    expect((await repository.create(original)).ok).toBe(true);

    expect(await repository.getById(campaignId, original.id)).toEqual({
      ok: true,
      value: original,
    });
  });

  it('rejects assignments to missing missions', async () => {
    const original = scene({
      missionId: ids.generate('mission'),
    });

    expect(await repository.create(original)).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await database.scenes.count()).toBe(0);
  });

  it('rejects cross-campaign mission assignments', async () => {
    const missionId = await seedMission(otherCampaignId);

    expect(await repository.create(scene({ missionId }))).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await database.scenes.count()).toBe(0);
  });

  it('persists assignment, reassignment and removal', async () => {
    const original = scene();
    const first = await seedMission();
    const second = await seedMission();

    expect((await repository.create(original)).ok).toBe(true);

    let current = original;

    for (const missionId of [first, second, null]) {
      const updated = updateScene(current, { missionId }, clock.now());

      if (!updated.ok) throw new Error(updated.error.message);

      expect(
        (await repository.update(updated.value, current.revision)).ok,
      ).toBe(true);

      current = updated.value;

      expect(await database.scenes.get(original.id)).toEqual(current);
    }

    expect(current).not.toHaveProperty('missionId');
    expect(current.revision).toBe(4);
    expect(current.id).toBe(original.id);
    expect(await database.missions.count()).toBe(2);
  });

  it('rejects invalid reassignment without modifying the scene', async () => {
    const original = scene({ missionId: await seedMission() });
    const foreign = await seedMission(otherCampaignId);
    const missing = ids.generate('mission');

    expect((await repository.create(original)).ok).toBe(true);

    for (const [missionId, code] of [
      [foreign, 'VALIDATION_ERROR'],
      [missing, 'NOT_FOUND'],
    ] as const) {
      const updated = updateScene(original, { missionId }, clock.now());

      if (!updated.ok) throw new Error(updated.error.message);

      expect(
        await repository.update(updated.value, original.revision),
      ).toMatchObject({
        ok: false,
        error: { code },
      });

      expect(await database.scenes.get(original.id)).toEqual(original);
    }
  });

  it('detects stored scenes with missing missions', async () => {
    const original = scene({
      missionId: ids.generate('mission'),
    });

    await database.scenes.add(original);

    expect(await repository.getById(campaignId, original.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await repository.listByCampaign(campaignId)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('detects stored cross-campaign mission relationships', async () => {
    const original = scene({
      missionId: await seedMission(otherCampaignId),
    });

    await database.scenes.add(original);

    expect(await repository.getById(campaignId, original.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await repository.listByCampaign(campaignId)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('detects corrupted parent missions', async () => {
    const missionId = await seedMission();
    const original = scene({ missionId });

    expect((await repository.create(original)).ok).toBe(true);

    await database.missions.update(missionId, { position: 0 });

    expect(await repository.getById(campaignId, original.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('permits equal positions in different mission groups', async () => {
    const first = await seedMission();
    const second = await seedMission();

    const records = [
      scene({ position: 1 }),
      scene({ missionId: first, position: 1 }),
      scene({ missionId: second, position: 1 }),
    ];

    for (const record of records) {
      expect((await repository.create(record)).ok).toBe(true);
    }

    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: records,
    });
  });

  it('rolls back mission reassignment when a transaction fails', async () => {
    const original = scene({ missionId: await seedMission() });
    const target = await seedMission();

    expect((await repository.create(original)).ok).toBe(true);

    const updated = updateScene(original, { missionId: target }, clock.now());

    if (!updated.ok) throw new Error(updated.error.message);

    const transaction = new DexieTransaction(database);

    const result = await transaction.run(async () => {
      const saved = await repository.update(updated.value, original.revision);

      if (!saved.ok) return saved;

      return applicationFailure(
        createApplicationError('UNEXPECTED_ERROR', 'Synthetic rollback'),
      );
    });

    expect(result.ok).toBe(false);
    expect(await database.scenes.get(original.id)).toEqual(original);
  });

  it('persists and clears optional locations', async () => {
    const original = scene({ location: 'Warehouse' });

    expect((await repository.create(original)).ok).toBe(true);

    const updated = updateScene(original, { location: null }, clock.now());

    if (!updated.ok) throw new Error(updated.error.message);

    expect((await repository.update(updated.value, original.revision)).ok).toBe(
      true,
    );

    expect(await database.scenes.get(original.id)).not.toHaveProperty(
      'location',
    );
  });

  it('rejects invalid persisted locations', () => {
    expect(
      sceneSchema.safeParse({
        ...scene(),
        location: 123,
      }).success,
    ).toBe(false);
  });
});
