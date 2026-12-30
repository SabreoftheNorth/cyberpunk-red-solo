import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';

import { DexieWorkspaceSelectionRepository } from '@infrastructure/persistence/repositories/dexie-workspace-selection-repository';

import { CreateCampaignHandler } from '@application/commands/create-campaign.handler';
import { CampaignLifecycleHandler } from '@application/commands/campaign-lifecycle.handler';

import {
  SelectCampaignHandler,
  ClearCampaignSelectionHandler,
} from '@application/commands/workspace-selection.handler';

import { GetSelectedCampaignHandler } from '@application/queries/get-selected-campaign.handler';

import { createCommand } from '@application/commands/command';
import { createQuery } from '@application/queries/query';

import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import type { Campaign } from '@domain/campaign';
import type { CampaignId } from '@domain/shared';

function setup() {
  const production = createDependencies(
    `workspace-application-${crypto.randomUUID()}`,
  );

  const dependencies = {
    ...production,
    workspaceSelection: new DexieWorkspaceSelectionRepository(
      production.database,
    ),
  };

  return {
    dependencies,
    create: new CreateCampaignHandler(dependencies),
    lifecycle: new CampaignLifecycleHandler(dependencies),
    select: new SelectCampaignHandler(dependencies),
    clear: new ClearCampaignSelectionHandler(dependencies),
    get: new GetSelectedCampaignHandler(dependencies),
  };
}

let system: ReturnType<typeof setup>;

beforeEach(async () => {
  system = setup();
  await system.dependencies.database.open();
});

afterEach(async () => {
  vi.restoreAllMocks();

  const database = system.dependencies.database;
  database.close();

  await Dexie.delete(database.name);
});

function context() {
  return system.dependencies.executionContexts.create();
}

async function createFixture(): Promise<Campaign> {
  const result = await system.create.execute(
    createCommand('campaign.create', {
      name: 'Workspace Campaign',
      approach: 'hybrid' as const,
    }),
    context(),
  );

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

function select(campaignId: CampaignId) {
  return system.select.execute(
    createCommand('workspace.select-campaign', { campaignId }),
    context(),
  );
}

function clear() {
  return system.clear.execute(
    createCommand('workspace.clear-campaign-selection', null),
    context(),
  );
}

function selected() {
  return system.get.execute(
    createQuery('workspace.get-selected-campaign', null),
    context(),
  );
}

function archive(campaign: Campaign) {
  return system.lifecycle.execute(
    createCommand('campaign.archive', {
      campaignId: campaign.id,
      expectedRevision: campaign.revision,
    }),
    context(),
  );
}

describe('Workspace selection commands and queries', () => {
  it('returns null before a campaign is selected', async () => {
    expect(await selected()).toEqual({ ok: true, value: null });
  });

  it('does not automatically select a newly created campaign', async () => {
    await createFixture();

    expect(await selected()).toEqual({ ok: true, value: null });
  });

  it('selects and retrieves an existing campaign', async () => {
    const campaign = await createFixture();

    expect(await select(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });

    expect(await selected()).toEqual({
      ok: true,
      value: campaign,
    });
  });

  it('switches between campaigns', async () => {
    const first = await createFixture();
    const second = await createFixture();

    await select(first.id);
    await select(second.id);

    expect(await selected()).toEqual({
      ok: true,
      value: second,
    });
  });

  it('does not change lifecycle or revision during selection', async () => {
    const campaign = await createFixture();

    await select(campaign.id);
    await clear();

    expect(await system.dependencies.campaigns.getById(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });
  });

  it('does not append selection events', async () => {
    const campaign = await createFixture();

    await select(campaign.id);
    await selected();
    await clear();

    expect(await system.dependencies.database.campaignEvents.count()).toBe(1);
  });

  it('clears selection without deleting campaigns', async () => {
    const campaign = await createFixture();

    await select(campaign.id);

    expect(await clear()).toEqual({ ok: true, value: null });
    expect(await selected()).toEqual({ ok: true, value: null });

    expect(await system.dependencies.database.campaigns.count()).toBe(1);
  });

  it('rejects selection of missing campaigns', async () => {
    expect(
      await select(system.dependencies.ids.generate('campaign')),
    ).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('rejects selection of archived campaigns', async () => {
    const campaign = await createFixture();

    await archive(campaign);

    expect(await select(campaign.id)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });
  });

  it('preserves previous selection after a failed switch', async () => {
    const campaign = await createFixture();

    await select(campaign.id);
    await select(system.dependencies.ids.generate('campaign'));

    expect(await selected()).toEqual({
      ok: true,
      value: campaign,
    });
  });

  it('reports dangling selection references without clearing them', async () => {
    const deps = system.dependencies;
    const missing = deps.ids.generate('campaign');

    await deps.workspaceSelection.setSelectedCampaignId(
      missing,
      deps.clock.now(),
    );

    expect(await selected()).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await deps.workspaceSelection.getSelectedCampaignId()).toEqual({
      ok: true,
      value: missing,
    });
  });

  it('reports stored selection of an archived campaign', async () => {
    const campaign = await createFixture();
    const deps = system.dependencies;

    await archive(campaign);

    await deps.workspaceSelection.setSelectedCampaignId(
      campaign.id,
      deps.clock.now(),
    );

    expect(await selected()).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });
  });

  it('retrieves the latest campaign revision', async () => {
    const campaign = await createFixture();

    await select(campaign.id);

    const activated = await system.lifecycle.execute(
      createCommand('campaign.activate', {
        campaignId: campaign.id,
        expectedRevision: campaign.revision,
      }),
      context(),
    );

    expect(activated.ok).toBe(true);
    expect(await selected()).toEqual(activated);
  });
});

describe('Atomic lifecycle and workspace coordination', () => {
  it('clears persisted selection when archiving', async () => {
    const campaign = await createFixture();

    await select(campaign.id);

    expect(await archive(campaign)).toMatchObject({
      ok: true,
      value: { status: 'archived' },
    });

    expect(await selected()).toEqual({ ok: true, value: null });

    expect(await system.dependencies.database.campaignEvents.count()).toBe(2);
  });

  it('preserves selection when archiving another campaign', async () => {
    const first = await createFixture();
    const second = await createFixture();

    await select(first.id);
    await archive(second);

    expect(await selected()).toEqual({
      ok: true,
      value: first,
    });
  });

  it('rolls back archival and selection clearing after event failure', async () => {
    const campaign = await createFixture();
    const deps = system.dependencies;

    await select(campaign.id);

    vi.spyOn(deps.campaignEvents, 'append').mockResolvedValue(
      applicationFailure(
        createApplicationError('CONFLICT', 'Simulated event failure.'),
      ),
    );

    expect(await archive(campaign)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await deps.campaigns.getById(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });

    expect(await selected()).toEqual({
      ok: true,
      value: campaign,
    });

    expect(await deps.database.campaignEvents.count()).toBe(1);
  });

  it('does not automatically reselect a restored campaign', async () => {
    const campaign = await createFixture();

    await select(campaign.id);

    const archived = await archive(campaign);

    if (!archived.ok) {
      throw new Error(archived.error.message);
    }

    expect(
      await system.lifecycle.execute(
        createCommand('campaign.restore', {
          campaignId: campaign.id,
          expectedRevision: archived.value.revision,
        }),
        context(),
      ),
    ).toMatchObject({ ok: true });

    expect(await selected()).toEqual({ ok: true, value: null });
  });

  it.each([true, false])(
    'maintains selection integrity during concurrent archival (select first: %s)',
    async (selectFirst) => {
      const campaign = await createFixture();

      const results = await Promise.all(
        selectFirst
          ? [select(campaign.id), archive(campaign)]
          : [archive(campaign), select(campaign.id)],
      );

      expect(results.some((result) => result.ok)).toBe(true);

      expect(
        await system.dependencies.campaigns.getById(campaign.id),
      ).toMatchObject({
        ok: true,
        value: { status: 'archived' },
      });

      expect(await selected()).toEqual({
        ok: true,
        value: null,
      });
    },
  );
});
