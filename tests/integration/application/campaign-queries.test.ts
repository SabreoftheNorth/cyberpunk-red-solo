import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';

import { GetCampaignHandler } from '@application/queries/get-campaign.handler';
import { ListCampaignsHandler } from '@application/queries/list-campaigns.handler';
import { createQuery } from '@application/queries/query';

import type { ListCampaignsParameters } from '@application/queries/campaign.queries';

import type { CampaignId } from '@domain/shared';

import { createCampaignFixtures } from '../../fixtures/campaign-fixtures';

let deps: ReturnType<typeof createDependencies>;
let fixtures: ReturnType<typeof createCampaignFixtures>;
let getHandler: GetCampaignHandler;
let listHandler: ListCampaignsHandler;

beforeEach(async () => {
  deps = createDependencies(`campaign-queries-${crypto.randomUUID()}`);

  await deps.database.open();

  fixtures = createCampaignFixtures();

  getHandler = new GetCampaignHandler(deps.campaigns);
  listHandler = new ListCampaignsHandler(deps.campaigns);
});

afterEach(async () => {
  vi.restoreAllMocks();

  deps.database.close();
  await Dexie.delete(deps.database.name);
});

function get(id: CampaignId) {
  return getHandler.execute(
    createQuery('campaign.get', { campaignId: id }),
    deps.executionContexts.create(),
  );
}

function list(parameters: ListCampaignsParameters = {}) {
  return listHandler.execute(
    createQuery('campaign.list', parameters),
    deps.executionContexts.create(),
  );
}

async function insert(campaign = fixtures.create()) {
  const result = await deps.campaigns.create(campaign);

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return campaign;
}

describe('Campaign retrieval queries', () => {
  it('retrieves a persisted campaign', async () => {
    const campaign = await insert();

    expect(await get(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });
  });

  it('reports missing campaigns', async () => {
    expect(await get(fixtures.ids.generate('campaign'))).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('rejects invalid identifiers', async () => {
    expect(await get('invalid' as CampaignId)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('propagates stored record corruption', async () => {
    const campaign = fixtures.create();

    await deps.database.campaigns.add({
      ...campaign,
      revision: 0,
    });

    expect(await get(campaign.id)).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });
});

describe('Campaign listing queries', () => {
  it('returns an empty collection', async () => {
    expect(await list()).toEqual({
      ok: true,
      value: [],
    });
  });

  it('retrieves multiple persisted campaigns', async () => {
    const first = await insert();
    const second = await insert();

    expect(await list()).toEqual({
      ok: true,
      value: [first, second],
    });
  });

  it('applies search and sorting', async () => {
    const first = await insert(
      fixtures.create({
        name: 'Example Zulu',
      }),
    );

    const second = await insert(
      fixtures.create({
        name: 'Example Alpha',
      }),
    );

    await insert(
      fixtures.create({
        name: 'Unmatched',
      }),
    );

    expect(
      await list({
        search: 'example',
        sort: 'name-ascending',
      }),
    ).toEqual({
      ok: true,
      value: [second, first],
    });
  });

  it('validates filters before accessing persistence', async () => {
    const repository = vi.spyOn(deps.campaigns, 'list');

    expect(
      await list({
        sort: 'invalid',
      } as unknown as ListCampaignsParameters),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(repository).not.toHaveBeenCalled();
  });

  it('propagates repository corruption errors', async () => {
    await insert();

    await deps.database.campaigns.add({
      ...fixtures.create(),
      name: '',
    });

    expect(await list()).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('does not mutate campaigns or append events', async () => {
    const campaign = await insert();

    await get(campaign.id);
    await list();

    expect(await deps.database.campaigns.get(campaign.id)).toEqual(campaign);

    expect(await deps.database.campaignEvents.count()).toBe(0);
  });
});
