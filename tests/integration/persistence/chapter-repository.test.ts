import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createCampaign } from '@domain/campaign';

import { createChapter, updateChapter } from '@domain/narrative/chapters';

import type { Chapter, CreateChapterInput } from '@domain/narrative/chapters';

import type { CampaignId } from '@domain/shared';

import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';
import { DexieChapterRepository } from '@infrastructure/persistence/repositories/dexie-chapter-repository';
import { DexieTransaction } from '@infrastructure/persistence/database/dexie-transaction';
import { chapterSchema } from '@infrastructure/persistence/schemas/chapter.schema';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

let database: SoloDatabase;
let repository: DexieChapterRepository;
let clock: FixedClock;
let ids: SequentialIdGenerator;
let campaignId: CampaignId;
let otherCampaignId: CampaignId;

function chapter(
  input: Partial<CreateChapterInput> = {},
  owner = campaignId,
): Chapter {
  const result = createChapter(
    ids.generate('chapter'),
    owner,
    {
      title: 'Example chapter',
      position: 1,
      ...input,
    },
    clock.now(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function revise(original: Chapter, position = 2): Chapter {
  const result = updateChapter(original, { position }, clock.now());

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
  database = new SoloDatabase(`chapter-repository-${crypto.randomUUID()}`);

  await database.open();

  repository = new DexieChapterRepository(database);
  clock = new FixedClock();
  ids = new SequentialIdGenerator();

  campaignId = await seedCampaign();
  otherCampaignId = await seedCampaign();
});

afterEach(async () => {
  database.close();
  await database.delete();
});

describe('Chapter persistence', () => {
  it('validates canonical records and rejects unknown fields', () => {
    const original = chapter();

    expect(chapterSchema.safeParse(original).success).toBe(true);

    expect(
      chapterSchema.safeParse({
        ...original,
        unexpected: true,
      }).success,
    ).toBe(false);
  });

  it('persists and retrieves chapters', async () => {
    const original = chapter();

    expect((await repository.create(original)).ok).toBe(true);

    expect(await repository.getById(campaignId, original.id)).toEqual({
      ok: true,
      value: original,
    });
  });

  it('returns an empty campaign chapter list', async () => {
    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [],
    });
  });

  it('rejects missing parent campaigns', async () => {
    const original = chapter({}, ids.generate('campaign'));

    expect(await repository.create(original)).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await database.chapters.count()).toBe(0);
  });

  it('rejects duplicate identifiers', async () => {
    const original = chapter();

    expect((await repository.create(original)).ok).toBe(true);

    expect(await repository.create(original)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });
  });

  it('allows duplicate titles and positions', async () => {
    expect((await repository.create(chapter())).ok).toBe(true);
    expect((await repository.create(chapter())).ok).toBe(true);

    expect(await database.chapters.count()).toBe(2);
  });

  it('rejects invalid initial status and revision', async () => {
    const original = chapter();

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
    const first = chapter();
    const second = chapter({}, otherCampaignId);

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

  it('returns chapters in explicit narrative order', async () => {
    const first = chapter({ position: 3 });
    const second = chapter({ position: 1 });
    const third = chapter({ position: 2 });

    for (const record of [first, third, second]) {
      expect((await repository.create(record)).ok).toBe(true);
    }

    expect(await repository.listByCampaign(campaignId)).toEqual({
      ok: true,
      value: [second, third, first],
    });
  });

  it('persists reordering without changing identity', async () => {
    const first = chapter({ position: 1 });
    const second = chapter({ position: 2 });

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
    const original = chapter();

    await repository.create(original);

    const first = revise(original, 2);
    const second = revise(original, 3);

    expect((await repository.update(first, 1)).ok).toBe(true);

    expect(await repository.update(second, 1)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await database.chapters.get(original.id)).toEqual(first);
  });

  it('rejects ownership reassignment', async () => {
    const original = chapter();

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

    expect(await database.chapters.get(original.id)).toEqual(original);
  });

  it('rejects invalid expected revisions', async () => {
    const original = chapter();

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
    const original = chapter();

    await database.chapters.add({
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

  it('rolls back chapter creation when a transaction fails', async () => {
    const original = chapter();
    const transaction = new DexieTransaction(database);

    const result = await transaction.run(async () => {
      const created = await repository.create(original);

      if (!created.ok) return created;

      return applicationFailure(
        createApplicationError('UNEXPECTED_ERROR', 'Synthetic rollback'),
      );
    });

    expect(result.ok).toBe(false);
    expect(await database.chapters.count()).toBe(0);
  });

  it('preserves records after reopening the database', async () => {
    const original = chapter();

    await repository.create(original);

    database.close();
    await database.open();

    expect(await repository.getById(campaignId, original.id)).toEqual({
      ok: true,
      value: original,
    });
  });
});
