import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createCampaign } from '@domain/campaign';

import {
  createParticipant,
  updateParticipant,
  transitionParticipant,
} from '@domain/campaign/participants';

import type {
  CampaignParticipant,
  CreateParticipantInput,
} from '@domain/campaign/participants';

import type { CampaignId } from '@domain/shared';

import { DexieParticipantRepository } from '@infrastructure/persistence/repositories/dexie-participant-repository';
import { DexieTransaction } from '@infrastructure/persistence/database/dexie-transaction';
import { participantSchema } from '@infrastructure/persistence/schemas/participant.schema';

import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

import { createTestDatabase } from '../../fixtures/persistence-fixtures';

let database: ReturnType<typeof createTestDatabase>;
let repository: DexieParticipantRepository;
let clock: FixedClock;
let ids: SequentialIdGenerator;
let campaignId: CampaignId;
let otherCampaignId: CampaignId;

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

function participant(
  owner = campaignId,
  input: Partial<CreateParticipantInput> = {},
): CampaignParticipant {
  const result = createParticipant(
    ids.generate('participant'),
    owner,
    {
      name: 'Example participant',
      participationType: 'protagonist',
      ...input,
    },
    clock.now(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

async function seedParticipant(owner = campaignId) {
  const record = participant(owner);
  const result = await repository.create(record);

  if (!result.ok) throw new Error(result.error.message);

  return record;
}

function edit(record: CampaignParticipant): CampaignParticipant {
  const result = updateParticipant(
    record,
    { name: 'Updated participant' },
    clock.now(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

beforeEach(async () => {
  database = createTestDatabase();
  repository = new DexieParticipantRepository(database);
  clock = new FixedClock();
  ids = new SequentialIdGenerator();

  await database.open();

  campaignId = await seedCampaign();
  otherCampaignId = await seedCampaign();
});

afterEach(async () => {
  database.close();
  await database.delete();
});

describe('Participant persistence schema', () => {
  it('accepts a valid participant', () => {
    const record = participant();

    expect(participantSchema.parse(record)).toEqual(record);
  });

  it('preserves optional fields', () => {
    const record = participant(campaignId, {
      alias: 'Example alias',
      role: 'Tech',
    });

    expect(participantSchema.parse(record)).toEqual(record);
  });

  it.each([
    { name: '' },
    { name: ' Untrimmed ' },
    { alias: '' },
    { role: '' },
    { status: 'unknown' },
    { participationType: 'unknown' },
    { revision: 0 },
    { revision: 1.5 },
    { campaignId: 'invalid' },
    { id: 'invalid' },
    { updatedAt: 'invalid' },
    { unexpectedField: true },
  ])('rejects malformed records: %j', (changes) => {
    expect(
      participantSchema.safeParse({
        ...participant(),
        ...changes,
      }).success,
    ).toBe(false);
  });
});

describe('Participant repository', () => {
  it('creates and retrieves participants', async () => {
    const record = await seedParticipant();

    expect(await repository.getById(campaignId, record.id)).toEqual({
      ok: true,
      value: record,
    });
  });

  it('returns an empty list for an existing campaign', async () => {
    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [],
    });
  });

  it('isolates participants by campaign', async () => {
    const first = await seedParticipant();
    const second = await seedParticipant(otherCampaignId);

    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [first],
    });

    expect(await repository.listByCampaign(otherCampaignId)).toEqual({
      ok: true,
      value: [second],
    });
  });

  it('rejects cross-campaign retrieval', async () => {
    const record = await seedParticipant();

    expect(await repository.getById(otherCampaignId, record.id)).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('rejects missing parent campaigns', async () => {
    const record = participant(ids.generate('campaign'));

    expect(await repository.create(record)).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await database.participants.count()).toBe(0);
  });

  it('rejects listing a nonexistent campaign', async () => {
    expect(
      await repository.listByCampaign(ids.generate('campaign')),
    ).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('rejects missing participants', async () => {
    expect(
      await repository.getById(campaignId, ids.generate('participant')),
    ).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('rejects duplicate identifiers', async () => {
    const record = await seedParticipant();

    expect(await repository.create(record)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await database.participants.count()).toBe(1);
  });

  it('allows duplicate participant names', async () => {
    await seedParticipant();
    await seedParticipant();

    expect(await database.participants.count()).toBe(2);
  });

  it('returns deterministic creation order', async () => {
    const first = participant();
    const second = participant();

    expect((await repository.create(second)).ok).toBe(true);
    expect((await repository.create(first)).ok).toBe(true);

    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [first, second],
    });
  });

  it('updates participants with the expected revision', async () => {
    const original = await seedParticipant();
    const updated = edit(original);

    expect(await repository.update(updated, 1)).toEqual({
      ok: true,
      value: undefined,
    });

    expect(await repository.getById(campaignId, original.id)).toEqual({
      ok: true,
      value: updated,
    });
  });

  it('rejects stale revisions without overwriting data', async () => {
    const original = await seedParticipant();
    const updated = edit(original);

    expect((await repository.update(updated, 1)).ok).toBe(true);

    expect(await repository.update(updated, 1)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await database.participants.get(original.id)).toEqual(updated);
  });

  it('rejects ownership reassignment', async () => {
    const original = await seedParticipant();

    const updated = {
      ...edit(original),
      campaignId: otherCampaignId,
    };

    expect(await repository.update(updated, 1)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await database.participants.get(original.id)).toEqual(original);
  });

  it.each([0, -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER])(
    'rejects invalid expected revision %s',
    async (revision) => {
      const original = await seedParticipant();

      expect(await repository.update(edit(original), revision)).toMatchObject({
        ok: false,
        error: { code: 'VALIDATION_ERROR' },
      });
    },
  );

  it('rejects inconsistent incoming revisions', async () => {
    const original = await seedParticipant();

    expect(
      await repository.update({ ...edit(original), revision: 3 }, 1),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('rejects changes to the creation timestamp', async () => {
    const original = await seedParticipant();

    clock.set('2026-01-02T00:00:00.000Z');

    const updated = {
      ...edit(original),
      createdAt: clock.now(),
    };

    expect(await repository.update(updated, 1)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('persists retirement and reactivation', async () => {
    const original = await seedParticipant();

    const retired = transitionParticipant(original, 'retired', clock.now());

    if (!retired.ok) throw new Error(retired.error.message);

    expect((await repository.update(retired.value, 1)).ok).toBe(true);

    const active = transitionParticipant(retired.value, 'active', clock.now());

    if (!active.ok) throw new Error(active.error.message);

    expect((await repository.update(active.value, 2)).ok).toBe(true);

    expect(await database.participants.get(original.id)).toEqual(active.value);
  });

  it('reports corrupt stored records', async () => {
    const record = await seedParticipant();

    await database.participants.put({
      ...record,
      name: '',
    });

    expect(await repository.getById(campaignId, record.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await repository.listByCampaign(campaignId)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('preserves participants after reopening', async () => {
    const record = await seedParticipant();

    database.close();
    await database.open();

    expect(await repository.getById(campaignId, record.id)).toEqual({
      ok: true,
      value: record,
    });
  });

  it('rolls back participant creation on transaction failure', async () => {
    const record = participant();
    const transaction = new DexieTransaction(database);

    const result = await transaction.run(async () => {
      const created = await repository.create(record);

      if (!created.ok) return created;

      return applicationFailure(
        createApplicationError('CONFLICT', 'Forced rollback.'),
      );
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await database.participants.count()).toBe(0);
  });

  it('rolls back participant updates on transaction failure', async () => {
    const original = await seedParticipant();
    const transaction = new DexieTransaction(database);

    const result = await transaction.run(async () => {
      const updated = await repository.update(edit(original), 1);

      if (!updated.ok) return updated;

      return applicationFailure(
        createApplicationError('CONFLICT', 'Forced rollback.'),
      );
    });

    expect(result.ok).toBe(false);

    expect(await database.participants.get(original.id)).toEqual(original);
  });
});
