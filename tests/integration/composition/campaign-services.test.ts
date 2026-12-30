import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';

import { createCommand } from '@application/commands/command';
import { createQuery } from '@application/queries/query';

import type { Campaign } from '@domain/campaign';
import type { CampaignLifecycleCommand } from '@application/commands/campaign.commands';

let deps: ReturnType<typeof createDependencies>;

beforeEach(async () => {
  deps = createDependencies(`campaign-services-${crypto.randomUUID()}`);
  await deps.database.open();
});

afterEach(async () => {
  deps.database.close();
  await Dexie.delete(deps.database.name);
});

function context() {
  return deps.executionContexts.create();
}

async function create(name = 'Example Campaign'): Promise<Campaign> {
  const result = await deps.campaignServices.commands.create.execute(
    createCommand('campaign.create', {
      name,
      approach: 'hybrid' as const,
    }),
    context(),
  );

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

async function transition(
  campaign: Campaign,
  type: CampaignLifecycleCommand['type'],
): Promise<Campaign> {
  const result = await deps.campaignServices.commands.lifecycle.execute(
    {
      type,
      payload: {
        campaignId: campaign.id,
        expectedRevision: campaign.revision,
      },
    },
    context(),
  );

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

function select(campaign: Campaign) {
  return deps.campaignServices.commands.select.execute(
    createCommand('workspace.select-campaign', {
      campaignId: campaign.id,
    }),
    context(),
  );
}

function selected() {
  return deps.campaignServices.queries.getSelected.execute(
    createQuery('workspace.get-selected-campaign', null),
    context(),
  );
}

function list() {
  return deps.campaignServices.queries.list.execute(
    createQuery('campaign.list', {}),
    context(),
  );
}

describe('Production campaign service composition', () => {
  it('exposes all command handlers', () => {
    expect(Object.keys(deps.campaignServices.commands)).toEqual([
      'create',
      'update',
      'lifecycle',
      'select',
      'clearSelection',
    ]);
  });

  it('exposes all query handlers', () => {
    expect(Object.keys(deps.campaignServices.queries)).toEqual([
      'get',
      'list',
      'getSelected',
    ]);
  });

  it('creates and retrieves campaigns through production services', async () => {
    const campaign = await create();

    expect(
      await deps.campaignServices.queries.get.execute(
        createQuery('campaign.get', {
          campaignId: campaign.id,
        }),
        context(),
      ),
    ).toEqual({ ok: true, value: campaign });
  });

  it('updates campaigns through production services', async () => {
    const campaign = await create();

    const updated = await deps.campaignServices.commands.update.execute(
      createCommand('campaign.update', {
        campaignId: campaign.id,
        expectedRevision: campaign.revision,
        changes: { name: 'Updated Campaign' },
      }),
      context(),
    );

    expect(updated).toMatchObject({
      ok: true,
      value: {
        name: 'Updated Campaign',
        revision: 2,
      },
    });
  });

  it('shares the same persistence adapters', async () => {
    const campaign = await create();

    await select(campaign);

    expect(await deps.campaigns.getById(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });

    expect(await deps.workspaceSelection.getSelectedCampaignId()).toEqual({
      ok: true,
      value: campaign.id,
    });
  });

  it('preserves campaigns and selection across composition recreation', async () => {
    const campaign = await create();

    await select(campaign);

    const databaseName = deps.database.name;
    deps.database.close();

    deps = createDependencies(databaseName);
    await deps.database.open();

    expect(await list()).toEqual({
      ok: true,
      value: [campaign],
    });

    expect(await selected()).toEqual({
      ok: true,
      value: campaign,
    });
  });

  it('supports the complete campaign lifecycle', async () => {
    let campaign = await create();

    await select(campaign);

    campaign = await transition(campaign, 'campaign.activate');
    campaign = await transition(campaign, 'campaign.pause');
    campaign = await transition(campaign, 'campaign.activate');
    campaign = await transition(campaign, 'campaign.complete');
    campaign = await transition(campaign, 'campaign.archive');

    expect(campaign.status).toBe('archived');
    expect(await selected()).toEqual({ ok: true, value: null });

    campaign = await transition(campaign, 'campaign.restore');

    expect(campaign.status).toBe('completed');
    expect(campaign.revision).toBe(7);
    expect(await selected()).toEqual({ ok: true, value: null });

    const events = await deps.campaignEvents.listByCampaign(campaign.id);

    expect(events).toMatchObject({
      ok: true,
      value: expect.arrayContaining([
        expect.objectContaining({ type: 'campaign.created' }),
        expect.objectContaining({ type: 'campaign.archived' }),
        expect.objectContaining({ type: 'campaign.restored' }),
      ]),
    });

    if (!events.ok) {
      throw new Error(events.error.message);
    }

    expect(events.value).toHaveLength(7);
  });

  it('clears selection through production services', async () => {
    const campaign = await create();

    await select(campaign);

    expect(
      await deps.campaignServices.commands.clearSelection.execute(
        createCommand('workspace.clear-campaign-selection', null),
        context(),
      ),
    ).toEqual({ ok: true, value: null });

    expect(await selected()).toEqual({ ok: true, value: null });
    expect(await list()).toEqual({ ok: true, value: [campaign] });
  });

  it('isolates separate application databases', async () => {
    const campaign = await create();
    await select(campaign);

    const other = createDependencies(
      `isolated-services-${crypto.randomUUID()}`,
    );

    try {
      await other.database.open();

      expect(
        await other.campaignServices.queries.list.execute(
          createQuery('campaign.list', {}),
          other.executionContexts.create(),
        ),
      ).toEqual({ ok: true, value: [] });

      expect(await other.workspaceSelection.getSelectedCampaignId()).toEqual({
        ok: true,
        value: null,
      });
    } finally {
      other.database.close();
      await Dexie.delete(other.database.name);
    }
  });

  it('preserves selection integrity across database connections', async () => {
    const campaign = await create();
    const other = createDependencies(deps.database.name);

    try {
      await other.database.open();

      await Promise.all([
        select(campaign),
        other.campaignServices.commands.lifecycle.execute(
          createCommand('campaign.archive', {
            campaignId: campaign.id,
            expectedRevision: campaign.revision,
          }),
          other.executionContexts.create(),
        ),
      ]);

      expect(await selected()).toEqual({
        ok: true,
        value: null,
      });

      expect(await deps.campaigns.getById(campaign.id)).toMatchObject({
        ok: true,
        value: { status: 'archived' },
      });
    } finally {
      other.database.close();
    }
  });
});
