import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createCampaign } from '@domain/campaign';
import { createMission } from '@domain/narrative/missions';
import { createObjective, updateObjective } from '@domain/narrative/objectives';

import type { CampaignId } from '@domain/shared';
import type { MissionId } from '@domain/narrative/missions';
import type {
  Objective,
  CreateObjectiveInput,
} from '@domain/narrative/objectives';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';
import { DexieObjectiveRepository } from '@infrastructure/persistence/repositories/dexie-objective-repository';
import { objectiveSchema } from '@infrastructure/persistence/schemas/objective.schema';
import { DexieTransaction } from '@infrastructure/persistence/database/dexie-transaction';

import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

let database: SoloDatabase;
let repository: DexieObjectiveRepository;
let ids: SequentialIdGenerator;
let clock: FixedClock;
let campaignId: CampaignId;
let otherCampaignId: CampaignId;
let missionId: MissionId;
let otherMissionId: MissionId;

async function seedCampaign() {
  const result = createCampaign(
    ids.generate('campaign'),
    { name: 'Example campaign', approach: 'hybrid' },
    clock.now(),
  );

  if (!result.ok) throw new Error(result.error.message);
  await database.campaigns.add(result.value);
  return result.value.id;
}

async function seedMission(owner = campaignId) {
  const result = createMission(
    ids.generate('mission'),
    owner,
    {
      title: 'Example mission',
      category: 'main',
      origin: 'authored',
      position: 1,
    },
    clock.now(),
  );

  if (!result.ok) throw new Error(result.error.message);
  await database.missions.add(result.value);
  return result.value.id;
}

function objective(
  input: Partial<CreateObjectiveInput> = {},
  owner = campaignId,
): Objective {
  const result = createObjective(
    ids.generate('objective'),
    owner,
    {
      missionId: owner === otherCampaignId ? otherMissionId : missionId,
      title: 'Example objective',
      position: 1,
      ...input,
    },
    clock.now(),
  );

  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

function revise(original: Objective) {
  const result = updateObjective(original, { position: 2 }, clock.now());

  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

beforeEach(async () => {
  database = new SoloDatabase(`objective-${crypto.randomUUID()}`);
  await database.open();

  repository = new DexieObjectiveRepository(database);
  ids = new SequentialIdGenerator();
  clock = new FixedClock();

  campaignId = await seedCampaign();
  otherCampaignId = await seedCampaign();
  missionId = await seedMission();
  otherMissionId = await seedMission(otherCampaignId);
});

afterEach(async () => {
  database.close();
  await database.delete();
});

describe('Objective persistence', () => {
  it('persists and retrieves objectives', async () => {
    const original = objective({ required: false });

    expect((await repository.create(original)).ok).toBe(true);
    expect(await repository.getById(campaignId, original.id)).toEqual({
      ok: true,
      value: original,
    });
  });

  it('returns an empty list', async () => {
    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [],
    });
  });

  it('isolates campaign records', async () => {
    const first = objective();
    const second = objective({}, otherCampaignId);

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

  it('rejects duplicate identifiers', async () => {
    const original = objective();

    await repository.create(original);

    expect(await repository.create(original)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });
  });

  it('rejects invalid initial revisions', async () => {
    expect(
      await repository.create({
        ...objective(),
        revision: 2,
      }),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('rejects invalid initial statuses', async () => {
    expect(
      await repository.create({
        ...objective(),
        status: 'completed',
      }),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('persists revision-protected updates', async () => {
    const original = objective();
    const updated = revise(original);

    await repository.create(original);

    expect((await repository.update(updated, 1)).ok).toBe(true);
    expect(await database.objectives.get(original.id)).toEqual(updated);
  });

  it('rejects stale revisions without changing records', async () => {
    const original = objective();
    const updated = revise(original);

    await repository.create(original);
    await repository.update(updated, 1);

    expect(await repository.update(updated, 1)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await database.objectives.get(original.id)).toEqual(updated);
  });

  it('sorts records deterministically', async () => {
    const first = objective({ position: 1 });
    const second = objective({ position: 2 });

    await repository.create(second);
    await repository.create(first);

    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [first, second],
    });
  });

  it('rejects unknown fields', () => {
    expect(
      objectiveSchema.safeParse({
        ...objective(),
        unexpected: true,
      }).success,
    ).toBe(false);
  });

  it('rejects missing mission identifiers', () => {
    expect(
      objectiveSchema.safeParse({
        ...objective(),
        missionId: undefined,
      }).success,
    ).toBe(false);
  });

  it('rejects nonboolean importance', () => {
    expect(
      objectiveSchema.safeParse({
        ...objective(),
        required: 'true',
      }).success,
    ).toBe(false);
  });

  it('detects corrupt stored objectives', async () => {
    const original = objective();
    await repository.create(original);
    await database.objectives.update(original.id, { position: 0 });

    expect(await repository.getById(campaignId, original.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('rolls back failed transactions', async () => {
    const original = objective();
    const transaction = new DexieTransaction(database);

    const result = await transaction.run(async () => {
      const created = await repository.create(original);
      if (!created.ok) return created;

      return applicationFailure(
        createApplicationError('CONFLICT', 'Synthetic rollback'),
      );
    });

    expect(result.ok).toBe(false);
    expect(await database.objectives.count()).toBe(0);
  });
});

describe('Objective relationship integrity', () => {
  it('rejects missing campaigns', async () => {
    expect(
      await repository.create(objective({}, ids.generate('campaign'))),
    ).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('rejects missing missions', async () => {
    expect(
      await repository.create(
        objective({
          missionId: ids.generate('mission'),
        }),
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('rejects cross-campaign mission relationships', async () => {
    expect(
      await repository.create(
        objective({
          missionId: otherMissionId,
        }),
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('rejects parent mission reassignment', async () => {
    const original = objective();
    const target = await seedMission();

    await repository.create(original);

    expect(
      await repository.update(
        {
          ...revise(original),
          missionId: target,
        },
        original.revision,
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await database.objectives.get(original.id)).toEqual(original);
  });

  it('detects missing stored parent missions', async () => {
    const original = objective();
    await repository.create(original);
    await database.missions.delete(missionId);

    expect(await repository.getById(campaignId, original.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await repository.listByCampaign(campaignId)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('detects corrupt parent mission records', async () => {
    const original = objective();
    await repository.create(original);
    await database.missions.update(missionId, { position: 0 });

    expect(await repository.getById(campaignId, original.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('detects stored cross-campaign relationships', async () => {
    await database.objectives.add(
      objective({
        missionId: otherMissionId,
      }),
    );

    expect(await repository.listByCampaign(campaignId)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('permits equal positions in different mission groups', async () => {
    const first = objective();
    const second = objective({ missionId: await seedMission() });

    expect((await repository.create(first)).ok).toBe(true);
    expect((await repository.create(second)).ok).toBe(true);

    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [first, second],
    });
  });

  it('does not modify the parent mission when resolving an objective', async () => {
    const original = objective();
    const parent = await database.missions.get(missionId);

    await repository.create(original);

    expect(
      await repository.update(
        {
          ...revise(original),
          status: 'completed',
        },
        1,
      ),
    ).toMatchObject({ ok: true });

    expect(await database.missions.get(missionId)).toEqual(parent);
  });
});
