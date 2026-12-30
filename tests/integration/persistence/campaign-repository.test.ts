import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  activateCampaign,
  archiveCampaign,
  restoreCampaign,
} from '@domain/campaign';

import type { Campaign } from '@domain/campaign';

import type { CampaignId } from '@domain/shared';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';

import { DexieCampaignRepository } from '@infrastructure/persistence/repositories/dexie-campaign-repository';

import { createCampaignFixtures } from '../../fixtures/campaign-fixtures';

let database: SoloDatabase;
let repository: DexieCampaignRepository;
let fixtures: ReturnType<typeof createCampaignFixtures>;

beforeEach(async () => {
  database = new SoloDatabase(`campaign-repository-${crypto.randomUUID()}`);

  await database.open();

  repository = new DexieCampaignRepository(database);
  fixtures = createCampaignFixtures();
});

afterEach(async () => {
  const name = database.name;

  database.close();

  await Dexie.delete(name);
});

async function insertCampaign(campaign = fixtures.create()): Promise<Campaign> {
  const result = await repository.create(campaign);

  expect(result.ok).toBe(true);

  return campaign;
}

describe('Dexie campaign repository creation', () => {
  it('creates a valid campaign', async () => {
    const campaign = await insertCampaign();

    expect(await database.campaigns.get(campaign.id)).toEqual(campaign);
  });

  it('rejects duplicate campaign identifiers', async () => {
    const campaign = await insertCampaign();

    expect(await repository.create(campaign)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await database.campaigns.count()).toBe(1);
  });

  it('permits duplicate campaign names', async () => {
    await insertCampaign();
    await insertCampaign();

    expect(await database.campaigns.count()).toBe(2);
  });

  it('rejects an invalid campaign', async () => {
    const campaign = {
      ...fixtures.create(),
      name: '',
    };

    expect(await repository.create(campaign)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await database.campaigns.count()).toBe(0);
  });

  it('rejects a non-initial revision', async () => {
    const campaign = {
      ...fixtures.create(),
      revision: 2,
    };

    expect(await repository.create(campaign)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('rejects a non-draft initial lifecycle', async () => {
    const campaign = {
      ...fixtures.create(),
      status: 'active' as const,
    };

    expect(await repository.create(campaign)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('rejects inconsistent initial timestamps', async () => {
    const campaign = fixtures.create();

    fixtures.clock.set('2026-01-02T00:00:00.000Z');

    expect(
      await repository.create({
        ...campaign,
        updatedAt: fixtures.clock.now(),
      }),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('stores an independent snapshot', async () => {
    const campaign = {
      ...fixtures.create(),
    };

    const originalName = campaign.name;

    await insertCampaign(campaign);

    campaign.name = 'Modified externally';

    expect(await database.campaigns.get(campaign.id)).toMatchObject({
      name: originalName,
    });
  });
});

describe('Dexie campaign repository retrieval', () => {
  it('retrieves an existing campaign', async () => {
    const campaign = await insertCampaign();

    expect(await repository.getById(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });
  });

  it('reports a missing campaign', async () => {
    expect(
      await repository.getById(fixtures.ids.generate('campaign')),
    ).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('rejects an invalid identifier', async () => {
    expect(await repository.getById('invalid' as CampaignId)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('reports a corrupted stored campaign', async () => {
    const campaign = fixtures.create();

    await database.campaigns.add({
      ...campaign,
      name: '',
    });

    expect(await repository.getById(campaign.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('does not remove corrupted records', async () => {
    const campaign = fixtures.create();

    await database.campaigns.add({
      ...campaign,
      revision: 0,
    });

    await repository.getById(campaign.id);

    expect(await database.campaigns.count()).toBe(1);
  });
});

describe('Dexie campaign repository listing', () => {
  it('returns an empty list for an empty database', async () => {
    expect(await repository.list()).toEqual({
      ok: true,
      value: [],
    });
  });

  it('returns multiple campaigns', async () => {
    const first = await insertCampaign();
    const second = await insertCampaign();

    expect(await repository.list()).toEqual({
      ok: true,
      value: [first, second],
    });
  });

  it('orders campaigns by creation timestamp', async () => {
    const earlier = fixtures.create();

    fixtures.clock.set('2026-01-02T00:00:00.000Z');

    const later = fixtures.create();

    await insertCampaign(later);
    await insertCampaign(earlier);

    expect(await repository.list()).toEqual({
      ok: true,
      value: [earlier, later],
    });
  });

  it('breaks timestamp ties by identifier', async () => {
    const first = fixtures.create();
    const second = fixtures.create();

    await insertCampaign(second);
    await insertCampaign(first);

    expect(await repository.list()).toEqual({
      ok: true,
      value: [first, second],
    });
  });

  it('includes archived campaigns', async () => {
    const campaign = await insertCampaign();

    const archived = archiveCampaign(campaign, fixtures.clock.now());

    if (!archived.ok) {
      throw new Error(archived.error.message);
    }

    expect(await repository.update(archived.value, 1)).toMatchObject({
      ok: true,
    });

    expect(await repository.list()).toEqual({
      ok: true,
      value: [archived.value],
    });
  });

  it('reports corruption instead of returning a partial list', async () => {
    await insertCampaign();

    await database.campaigns.add({
      ...fixtures.create(),
      revision: 0,
    });

    expect(await repository.list()).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });
});

describe('Dexie campaign repository updates', () => {
  it('persists a valid campaign update', async () => {
    const campaign = await insertCampaign();

    const updated = fixtures.update(campaign, {
      name: 'Updated Campaign',
    });

    expect(await repository.update(updated, 1)).toMatchObject({ ok: true });

    expect(await database.campaigns.get(campaign.id)).toEqual(updated);
  });

  it('reports a missing campaign without inserting it', async () => {
    const campaign = fixtures.create();

    const updated = fixtures.update(campaign, {
      name: 'Updated Campaign',
    });

    expect(await repository.update(updated, 1)).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await database.campaigns.count()).toBe(0);
  });

  it('rejects stale revisions', async () => {
    const campaign = await insertCampaign();

    const first = fixtures.update(campaign, {
      name: 'First update',
    });

    const second = fixtures.update(campaign, {
      name: 'Stale update',
    });

    await repository.update(first, 1);

    expect(await repository.update(second, 1)).toMatchObject({
      ok: false,
      error: {
        code: 'CONFLICT',
        details: {
          expectedRevision: 1,
          actualRevision: 2,
        },
      },
    });

    expect(await database.campaigns.get(campaign.id)).toEqual(first);
  });

  it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER])(
    'rejects invalid expected revision %s',
    async (revision) => {
      const campaign = await insertCampaign();

      const updated = fixtures.update(campaign, {
        name: 'Updated Campaign',
      });

      expect(await repository.update(updated, revision)).toMatchObject({
        ok: false,
        error: { code: 'VALIDATION_ERROR' },
      });
    },
  );

  it('rejects skipped incoming revisions', async () => {
    const campaign = await insertCampaign();

    expect(
      await repository.update({ ...campaign, revision: 3 }, 1),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('rejects unchanged incoming revisions', async () => {
    const campaign = await insertCampaign();

    expect(await repository.update(campaign, 1)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('rejects changed creation timestamps', async () => {
    const campaign = await insertCampaign();

    fixtures.clock.set('2026-01-02T00:00:00.000Z');

    const updated = fixtures.update(campaign, {});

    expect(
      await repository.update(
        {
          ...updated,
          createdAt: fixtures.clock.now(),
        },
        1,
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('rejects backwards update timestamps', async () => {
    const campaign = await insertCampaign();

    fixtures.clock.set('2026-01-02T00:00:00.000Z');

    const updated = fixtures.update(campaign, {});

    await repository.update(updated, 1);

    expect(
      await repository.update(
        {
          ...updated,
          revision: 3,
          updatedAt: campaign.createdAt,
        },
        2,
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('rejects invalid incoming records without modifying storage', async () => {
    const campaign = await insertCampaign();

    expect(
      await repository.update(
        {
          ...campaign,
          revision: 2,
          name: '',
        },
        1,
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await database.campaigns.get(campaign.id)).toEqual(campaign);
  });

  it('rejects updates over corrupted stored records', async () => {
    const campaign = fixtures.create();

    await database.campaigns.add({
      ...campaign,
      name: '',
    });

    const updated = fixtures.update(campaign, {});

    expect(await repository.update(updated, 1)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('persists cleared optional properties', async () => {
    const campaign = await insertCampaign(
      fixtures.create({
        settingYear: 2045,
        startingLocation: 'Example District',
      }),
    );

    const updated = fixtures.update(campaign, {
      settingYear: null,
      startingLocation: null,
    });

    await repository.update(updated, 1);

    const stored = await database.campaigns.get(campaign.id);

    expect(stored).toEqual(updated);
    expect(stored).not.toHaveProperty('settingYear');
    expect(stored).not.toHaveProperty('startingLocation');
  });

  it('persists lifecycle transitions and restoration', async () => {
    const campaign = await insertCampaign();

    const active = activateCampaign(campaign, fixtures.clock.now());

    if (!active.ok) {
      throw new Error(active.error.message);
    }

    expect(await repository.update(active.value, 1)).toMatchObject({
      ok: true,
    });

    const archived = archiveCampaign(active.value, fixtures.clock.now());

    if (!archived.ok) {
      throw new Error(archived.error.message);
    }

    expect(await repository.update(archived.value, 2)).toMatchObject({
      ok: true,
    });

    const restored = restoreCampaign(archived.value, fixtures.clock.now());

    if (!restored.ok) {
      throw new Error(restored.error.message);
    }

    expect(await repository.update(restored.value, 3)).toMatchObject({
      ok: true,
    });

    expect(await repository.getById(campaign.id)).toMatchObject({
      ok: true,
      value: {
        status: 'active',
        revision: 4,
      },
    });

    expect(await database.campaigns.get(campaign.id)).not.toHaveProperty(
      'archivedFromStatus',
    );
  });
});

describe('Concurrent campaign writes', () => {
  it('permits only one simultaneous update from the same revision', async () => {
    const campaign = await insertCampaign();

    const first = fixtures.update(campaign, {
      name: 'First writer',
    });

    const second = fixtures.update(campaign, {
      name: 'Second writer',
    });

    const results = await Promise.all([
      repository.update(first, 1),
      repository.update(second, 1),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);

    expect(results.filter((result) => !result.ok)).toEqual([
      expect.objectContaining({
        error: expect.objectContaining({
          code: 'CONFLICT',
        }),
      }),
    ]);

    const stored = await database.campaigns.get(campaign.id);

    expect(stored).toMatchObject({ revision: 2 });
    expect([first, second]).toContainEqual(stored);
  });

  it('protects against simultaneous updates from separate connections', async () => {
    const campaign = await insertCampaign();

    const secondDatabase = new SoloDatabase(database.name);

    try {
      await secondDatabase.open();

      const secondRepository = new DexieCampaignRepository(secondDatabase);

      const first = fixtures.update(campaign, {
        name: 'Connection A',
      });

      const second = fixtures.update(campaign, {
        name: 'Connection B',
      });

      const results = await Promise.all([
        repository.update(first, 1),
        secondRepository.update(second, 1),
      ]);

      expect(results.filter((result) => result.ok)).toHaveLength(1);

      expect(results.filter((result) => !result.ok)).toEqual([
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'CONFLICT',
          }),
        }),
      ]);

      const stored = await database.campaigns.get(campaign.id);

      expect(stored).toMatchObject({ revision: 2 });
      expect([first, second]).toContainEqual(stored);
    } finally {
      secondDatabase.close();
    }
  });

  it('rejects simultaneous duplicate creation', async () => {
    const campaign = fixtures.create();

    const results = await Promise.all([
      repository.create(campaign),
      repository.create(campaign),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);

    expect(results.filter((result) => !result.ok)).toEqual([
      expect.objectContaining({
        error: expect.objectContaining({
          code: 'CONFLICT',
        }),
      }),
    ]);

    expect(await database.campaigns.count()).toBe(1);
  });
});

describe('Stored campaign identifier integrity', () => {
  const uppercaseId = '550E8400-E29B-41D4-A716-446655440000' as CampaignId;

  it('rejects noncanonical incoming campaign identifiers', async () => {
    const campaign = {
      ...fixtures.create(),
      id: uppercaseId,
    };

    expect(await repository.create(campaign)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await database.campaigns.count()).toBe(0);
  });

  it('reports noncanonical stored identifiers as corruption', async () => {
    const campaign = {
      ...fixtures.create(),
      id: uppercaseId,
    };

    await database.campaigns.add(campaign);

    expect(await repository.list()).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await database.campaigns.count()).toBe(1);
  });
});
