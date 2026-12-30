import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';

import { CreateCampaignHandler } from '@application/commands/create-campaign.handler';
import { CampaignLifecycleHandler } from '@application/commands/campaign-lifecycle.handler';
import { createCommand } from '@application/commands/command';

import type { CampaignLifecycleCommand } from '@application/commands/campaign.commands';

import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import type { Campaign } from '@domain/campaign';
import type { CampaignId } from '@domain/shared';

function setup() {
  const production = createDependencies(
    `campaign-lifecycle-${crypto.randomUUID()}`,
  );

  const workspaceSelection = {
    getSelectedCampaignId: vi.fn(async () =>
      applicationSuccess<CampaignId | null>(null),
    ),

    clearSelectedCampaignId: vi.fn(async () => applicationSuccess(undefined)),

    setSelectedCampaignId: vi.fn(async () => applicationSuccess(undefined)),
  };

  const dependencies = {
    ...production,
    workspaceSelection,
  };

  return {
    dependencies,
    createHandler: new CreateCampaignHandler(dependencies),
    lifecycleHandler: new CampaignLifecycleHandler(dependencies),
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

async function createFixture(): Promise<Campaign> {
  const result = await system.createHandler.execute(
    createCommand('campaign.create', {
      name: 'Lifecycle Campaign',
      approach: 'hybrid' as const,
    }),
    system.dependencies.executionContexts.create(),
  );

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

function transition(
  campaign: Campaign,
  type: CampaignLifecycleCommand['type'],
  expectedRevision = campaign.revision,
) {
  const payload = {
    campaignId: campaign.id,
    expectedRevision,
  };

  const command: CampaignLifecycleCommand = { type, payload };

  return system.lifecycleHandler.execute(
    command,
    system.dependencies.executionContexts.create(),
  );
}

async function requireTransition(
  campaign: Campaign,
  type: CampaignLifecycleCommand['type'],
): Promise<Campaign> {
  const result = await transition(campaign, type);

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

async function eventsFor(campaign: Campaign) {
  const result = await system.dependencies.campaignEvents.listByCampaign(
    campaign.id,
  );

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

describe('Campaign lifecycle application commands', () => {
  it('activates a draft campaign', async () => {
    const campaign = await createFixture();

    expect(await transition(campaign, 'campaign.activate')).toMatchObject({
      ok: true,
      value: { status: 'active', revision: 2 },
    });
  });

  it('pauses and resumes an active campaign', async () => {
    const draft = await createFixture();
    const active = await requireTransition(draft, 'campaign.activate');
    const paused = await requireTransition(active, 'campaign.pause');

    expect(paused.status).toBe('paused');

    expect(await transition(paused, 'campaign.activate')).toMatchObject({
      ok: true,
      value: { status: 'active', revision: 4 },
    });
  });

  it('completes and reopens a campaign', async () => {
    const draft = await createFixture();
    const active = await requireTransition(draft, 'campaign.activate');

    const completed = await requireTransition(active, 'campaign.complete');

    expect(completed.status).toBe('completed');

    expect(await transition(completed, 'campaign.activate')).toMatchObject({
      ok: true,
      value: { status: 'active', revision: 4 },
    });
  });

  it('archives and restores the previous status', async () => {
    const draft = await createFixture();
    const active = await requireTransition(draft, 'campaign.activate');

    const archived = await requireTransition(active, 'campaign.archive');

    expect(archived).toMatchObject({
      status: 'archived',
      archivedFromStatus: 'active',
    });

    const restored = await requireTransition(archived, 'campaign.restore');

    expect(restored.status).toBe('active');
    expect(restored).not.toHaveProperty('archivedFromStatus');
  });

  it('persists the resulting campaign', async () => {
    const campaign = await createFixture();

    const result = await transition(campaign, 'campaign.activate');

    expect(await system.dependencies.campaigns.getById(campaign.id)).toEqual(
      result,
    );
  });

  it('records the correct lifecycle event', async () => {
    const campaign = await createFixture();

    await requireTransition(campaign, 'campaign.activate');

    expect(await eventsFor(campaign)).toContainEqual(
      expect.objectContaining({
        type: 'campaign.activated',
        campaignId: campaign.id,
        payload: {
          previousStatus: 'draft',
          status: 'active',
          previousRevision: 1,
          revision: 2,
        },
      }),
    );
  });

  it('records all lifecycle event types', async () => {
    let campaign = await createFixture();

    const commands = [
      'campaign.activate',
      'campaign.pause',
      'campaign.activate',
      'campaign.complete',
      'campaign.archive',
      'campaign.restore',
    ] as const;

    for (const command of commands) {
      campaign = await requireTransition(campaign, command);
    }

    const events = await eventsFor(campaign);

    expect(events).toHaveLength(7);

    expect(events.map((event) => event.type)).toEqual(
      expect.arrayContaining([
        'campaign.created',
        'campaign.activated',
        'campaign.paused',
        'campaign.completed',
        'campaign.archived',
        'campaign.restored',
      ]),
    );
  });

  it.each(['campaign.pause', 'campaign.complete', 'campaign.restore'] as const)(
    'rejects %s from draft status',
    async (type) => {
      const campaign = await createFixture();

      expect(await transition(campaign, type)).toMatchObject({
        ok: false,
        error: {
          code: 'DOMAIN_ERROR',
          domainError: { code: 'INVALID_STATE' },
        },
      });

      expect(await eventsFor(campaign)).toHaveLength(1);
    },
  );

  it('rejects stale revisions', async () => {
    const campaign = await createFixture();

    await requireTransition(campaign, 'campaign.activate');

    expect(await transition(campaign, 'campaign.archive')).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await eventsFor(campaign)).toHaveLength(2);
  });

  it('rejects invalid revisions', async () => {
    const campaign = await createFixture();

    expect(await transition(campaign, 'campaign.activate', 0)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('reports a missing campaign', async () => {
    const campaign = await createFixture();

    const missing = {
      ...campaign,
      id: system.dependencies.ids.generate('campaign'),
    };

    expect(await transition(missing, 'campaign.activate')).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('rolls back a transition when event persistence fails', async () => {
    const campaign = await createFixture();

    vi.spyOn(system.dependencies.campaignEvents, 'append').mockResolvedValue(
      applicationFailure(createApplicationError('CONFLICT', 'Event failure.')),
    );

    expect(await transition(campaign, 'campaign.activate')).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await system.dependencies.campaigns.getById(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });

    expect(await eventsFor(campaign)).toHaveLength(1);
  });

  it('permits only one concurrent lifecycle mutation', async () => {
    const campaign = await createFixture();

    const results = await Promise.all([
      transition(campaign, 'campaign.activate'),
      transition(campaign, 'campaign.archive'),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);

    expect(results.filter((result) => !result.ok)).toEqual([
      expect.objectContaining({
        error: expect.objectContaining({ code: 'CONFLICT' }),
      }),
    ]);

    expect(await eventsFor(campaign)).toHaveLength(2);
  });
});

describe('Lifecycle workspace selection coordination', () => {
  it('clears selection when archiving the selected campaign', async () => {
    const campaign = await createFixture();

    const selection = system.dependencies.workspaceSelection;

    selection.getSelectedCampaignId.mockResolvedValue(
      applicationSuccess(campaign.id),
    );

    expect(await transition(campaign, 'campaign.archive')).toMatchObject({
      ok: true,
    });

    expect(selection.clearSelectedCampaignId).toHaveBeenCalledOnce();
  });

  it('preserves selection of another campaign', async () => {
    const campaign = await createFixture();
    const other = await createFixture();

    const selection = system.dependencies.workspaceSelection;

    selection.getSelectedCampaignId.mockResolvedValue(
      applicationSuccess(other.id),
    );

    await requireTransition(campaign, 'campaign.archive');

    expect(selection.clearSelectedCampaignId).not.toHaveBeenCalled();
  });

  it('does not automatically select restored campaigns', async () => {
    const campaign = await createFixture();

    const archived = await requireTransition(campaign, 'campaign.archive');

    await requireTransition(archived, 'campaign.restore');

    expect(
      system.dependencies.workspaceSelection.setSelectedCampaignId,
    ).not.toHaveBeenCalled();
  });

  it('rolls back archival when selection retrieval fails', async () => {
    const campaign = await createFixture();

    system.dependencies.workspaceSelection.getSelectedCampaignId.mockResolvedValue(
      applicationFailure(
        createApplicationError(
          'PERSISTENCE_ERROR',
          'Selection retrieval failed.',
        ),
      ),
    );

    expect(await transition(campaign, 'campaign.archive')).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await system.dependencies.campaigns.getById(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });

    expect(await eventsFor(campaign)).toHaveLength(1);
  });

  it('rolls back archival when selection clearing fails', async () => {
    const campaign = await createFixture();

    const selection = system.dependencies.workspaceSelection;

    selection.getSelectedCampaignId.mockResolvedValue(
      applicationSuccess(campaign.id),
    );

    selection.clearSelectedCampaignId.mockResolvedValue(
      applicationFailure(
        createApplicationError(
          'PERSISTENCE_ERROR',
          'Selection clearing failed.',
        ),
      ),
    );

    expect(await transition(campaign, 'campaign.archive')).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await system.dependencies.campaigns.getById(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });

    expect(await eventsFor(campaign)).toHaveLength(1);
  });
});
