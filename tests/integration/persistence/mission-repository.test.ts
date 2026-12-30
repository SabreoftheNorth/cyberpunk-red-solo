import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createCampaign } from '@domain/campaign';
import { createChapter } from '@domain/narrative/chapters';
import type { ChapterId } from '@domain/narrative/chapters';

import { createMission, updateMission } from '@domain/narrative/missions';

import type { Mission, CreateMissionInput } from '@domain/narrative/missions';

import type { CampaignId } from '@domain/shared';

import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';
import { DexieMissionRepository } from '@infrastructure/persistence/repositories/dexie-mission-repository';
import { DexieTransaction } from '@infrastructure/persistence/database/dexie-transaction';
import { missionSchema } from '@infrastructure/persistence/schemas/mission.schema';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

let database: SoloDatabase;
let repository: DexieMissionRepository;
let clock: FixedClock;
let ids: SequentialIdGenerator;
let campaignId: CampaignId;
let otherCampaignId: CampaignId;

function mission(
  input: Partial<CreateMissionInput> = {},
  owner = campaignId,
): Mission {
  const result = createMission(
    ids.generate('mission'),
    owner,
    {
      category: 'main',
      origin: 'authored',
      title: 'Example mission',
      position: 1,
      ...input,
    },
    clock.now(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function revise(original: Mission, position = 2): Mission {
  const result = updateMission(original, { position }, clock.now());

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
  database = new SoloDatabase(`mission-repository-${crypto.randomUUID()}`);

  await database.open();

  repository = new DexieMissionRepository(database);
  clock = new FixedClock();
  ids = new SequentialIdGenerator();

  campaignId = await seedCampaign();
  otherCampaignId = await seedCampaign();
});

afterEach(async () => {
  database.close();
  await database.delete();
});

describe('Mission persistence', () => {
  it('validates canonical records and rejects unknown fields', () => {
    const original = mission();

    expect(missionSchema.safeParse(original).success).toBe(true);

    expect(
      missionSchema.safeParse({
        ...original,
        unexpected: true,
      }).success,
    ).toBe(false);
  });

  it('persists and retrieves missions', async () => {
    const original = mission();

    expect((await repository.create(original)).ok).toBe(true);

    expect(await repository.getById(campaignId, original.id)).toEqual({
      ok: true,
      value: original,
    });
  });

  it('returns an empty campaign mission list', async () => {
    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [],
    });
  });

  it('rejects missing parent campaigns', async () => {
    const original = mission({}, ids.generate('campaign'));

    expect(await repository.create(original)).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await database.missions.count()).toBe(0);
  });

  it('rejects duplicate identifiers', async () => {
    const original = mission();

    expect((await repository.create(original)).ok).toBe(true);

    expect(await repository.create(original)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });
  });

  it('allows duplicate titles and positions', async () => {
    expect((await repository.create(mission())).ok).toBe(true);
    expect((await repository.create(mission())).ok).toBe(true);

    expect(await database.missions.count()).toBe(2);
  });

  it('rejects invalid initial status and revision', async () => {
    const original = mission();

    expect(
      await repository.create({
        ...original,
        status: 'completed',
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
    const first = mission();
    const second = mission({}, otherCampaignId);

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

  it('returns missions in explicit narrative order', async () => {
    const first = mission({ position: 3 });
    const second = mission({ position: 1 });
    const third = mission({ position: 2 });

    for (const record of [first, third, second]) {
      expect((await repository.create(record)).ok).toBe(true);
    }

    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [second, third, first],
    });
  });

  it('persists reordering without changing identity', async () => {
    const first = mission({ position: 1 });
    const second = mission({ position: 2 });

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
    const original = mission();

    await repository.create(original);

    const first = revise(original, 2);
    const second = revise(original, 3);

    expect((await repository.update(first, 1)).ok).toBe(true);

    expect(await repository.update(second, 1)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await database.missions.get(original.id)).toEqual(first);
  });

  it('rejects ownership reassignment', async () => {
    const original = mission();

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

    expect(await database.missions.get(original.id)).toEqual(original);
  });

  it('rejects invalid expected revisions', async () => {
    const original = mission();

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
    const original = mission();

    await database.missions.add({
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

  it('rolls back mission creation when a transaction fails', async () => {
    const original = mission();
    const transaction = new DexieTransaction(database);

    const result = await transaction.run(async () => {
      const created = await repository.create(original);

      if (!created.ok) return created;

      return applicationFailure(
        createApplicationError('UNEXPECTED_ERROR', 'Synthetic rollback'),
      );
    });

    expect(result.ok).toBe(false);
    expect(await database.missions.count()).toBe(0);
  });

  it('preserves records after reopening the database', async () => {
    const original = mission();

    await repository.create(original);

    database.close();
    await database.open();

    expect(await repository.getById(campaignId, original.id)).toEqual({
      ok: true,
      value: original,
    });
  });
});

async function seedChapter(owner = campaignId): Promise<ChapterId> {
  const result = createChapter(
    ids.generate('chapter'),
    owner,
    { title: 'Example chapter', position: 1 },
    clock.now(),
  );

  if (!result.ok) throw new Error(result.error.message);

  await database.chapters.add(result.value);

  return result.value.id;
}

describe('Mission relationship integrity', () => {
  it('persists standalone missions without chapter assignments', async () => {
    const original = mission();

    expect((await repository.create(original)).ok).toBe(true);

    const stored = await database.missions.get(original.id);

    expect(stored).toEqual(original);
    expect(stored).not.toHaveProperty('chapterId');
  });

  it('persists missions assigned to existing chapters', async () => {
    const chapterId = await seedChapter();
    const original = mission({ chapterId });

    expect((await repository.create(original)).ok).toBe(true);

    expect(await repository.getById(campaignId, original.id)).toEqual({
      ok: true,
      value: original,
    });
  });

  it('rejects assignments to missing chapters', async () => {
    const original = mission({
      chapterId: ids.generate('chapter'),
    });

    expect(await repository.create(original)).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await database.missions.count()).toBe(0);
  });

  it('rejects cross-campaign chapter assignments', async () => {
    const chapterId = await seedChapter(otherCampaignId);

    expect(await repository.create(mission({ chapterId }))).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await database.missions.count()).toBe(0);
  });

  it('persists assignment, reassignment and removal', async () => {
    const original = mission();
    const first = await seedChapter();
    const second = await seedChapter();

    expect((await repository.create(original)).ok).toBe(true);

    let current = original;

    for (const chapterId of [first, second, null]) {
      const updated = updateMission(current, { chapterId }, clock.now());

      if (!updated.ok) throw new Error(updated.error.message);

      expect(
        (await repository.update(updated.value, current.revision)).ok,
      ).toBe(true);

      current = updated.value;

      expect(await database.missions.get(original.id)).toEqual(current);
    }

    expect(current).not.toHaveProperty('chapterId');
    expect(current.revision).toBe(4);
    expect(current.id).toBe(original.id);
    expect(await database.chapters.count()).toBe(2);
  });

  it('rejects invalid reassignment without modifying the mission', async () => {
    const original = mission({ chapterId: await seedChapter() });
    const foreign = await seedChapter(otherCampaignId);
    const missing = ids.generate('chapter');

    expect((await repository.create(original)).ok).toBe(true);

    for (const [chapterId, code] of [
      [foreign, 'VALIDATION_ERROR'],
      [missing, 'NOT_FOUND'],
    ] as const) {
      const updated = updateMission(original, { chapterId }, clock.now());

      if (!updated.ok) throw new Error(updated.error.message);

      expect(
        await repository.update(updated.value, original.revision),
      ).toMatchObject({
        ok: false,
        error: { code },
      });

      expect(await database.missions.get(original.id)).toEqual(original);
    }
  });

  it('detects stored missions with missing chapters', async () => {
    const original = mission({
      chapterId: ids.generate('chapter'),
    });

    await database.missions.add(original);

    expect(await repository.getById(campaignId, original.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await repository.listByCampaign(campaignId)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('detects stored cross-campaign chapter relationships', async () => {
    const original = mission({
      chapterId: await seedChapter(otherCampaignId),
    });

    await database.missions.add(original);

    expect(await repository.getById(campaignId, original.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await repository.listByCampaign(campaignId)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('detects corrupted parent chapters', async () => {
    const chapterId = await seedChapter();
    const original = mission({ chapterId });

    expect((await repository.create(original)).ok).toBe(true);

    await database.chapters.update(chapterId, { position: 0 });

    expect(await repository.getById(campaignId, original.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('permits equal positions in different chapter groups', async () => {
    const first = await seedChapter();
    const second = await seedChapter();

    const records = [
      mission({ position: 1 }),
      mission({ chapterId: first, position: 1 }),
      mission({ chapterId: second, position: 1 }),
    ];

    for (const record of records) {
      expect((await repository.create(record)).ok).toBe(true);
    }

    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: records,
    });
  });

  it('rolls back chapter reassignment when a transaction fails', async () => {
    const original = mission({ chapterId: await seedChapter() });
    const target = await seedChapter();

    expect((await repository.create(original)).ok).toBe(true);

    const updated = updateMission(original, { chapterId: target }, clock.now());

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
    expect(await database.missions.get(original.id)).toEqual(original);
  });

  it('rejects invalid persisted categories and origins', () => {
    const original = mission();

    expect(
      missionSchema.safeParse({
        ...original,
        category: 'invalid',
      }).success,
    ).toBe(false);

    expect(
      missionSchema.safeParse({
        ...original,
        origin: 'invalid',
      }).success,
    ).toBe(false);
  });
});
