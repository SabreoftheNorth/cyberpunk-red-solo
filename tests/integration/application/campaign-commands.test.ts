import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';

import { CreateCampaignHandler } from '@application/commands/create-campaign.handler';
import { UpdateCampaignHandler } from '@application/commands/update-campaign.handler';
import { createCommand } from '@application/commands/command';

import { CampaignEventFactory } from '@application/events/campaign-event-factory';
import { ExecutionContextFactory } from '@application/shared/execution-context-factory';

import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import { archiveCampaign } from '@domain/campaign';

import type {
  Campaign,
  CreateCampaignInput,
  UpdateCampaignInput,
} from '@domain/campaign';

import type { CampaignId } from '@domain/shared';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

function setup() {
  const production = createDependencies(
    `campaign-commands-${crypto.randomUUID()}`,
  );

  const clock = new FixedClock();
  const ids = new SequentialIdGenerator();

  const dependencies = {
    ...production,
    clock,
    ids,
    eventFactory: new CampaignEventFactory({ clock, ids }),
    executionContexts: new ExecutionContextFactory({ clock, ids }),
  };

  return {
    dependencies,
    createHandler: new CreateCampaignHandler(dependencies),
    updateHandler: new UpdateCampaignHandler(dependencies),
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

function create(input: Partial<CreateCampaignInput> = {}) {
  return system.createHandler.execute(
    createCommand('campaign.create', {
      name: 'Example Campaign',
      approach: 'hybrid',
      ...input,
    }),
    system.dependencies.executionContexts.create(),
  );
}

async function createFixture(): Promise<Campaign> {
  const result = await create();

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

function update(
  campaign: Campaign,
  changes: UpdateCampaignInput,
  expectedRevision = campaign.revision,
) {
  return system.updateHandler.execute(
    createCommand('campaign.update', {
      campaignId: campaign.id,
      expectedRevision,
      changes,
    }),
    system.dependencies.executionContexts.create(),
  );
}

async function eventsFor(campaignId: CampaignId) {
  const result =
    await system.dependencies.campaignEvents.listByCampaign(campaignId);

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

function failEventAppend() {
  return vi
    .spyOn(system.dependencies.campaignEvents, 'append')
    .mockResolvedValue(
      applicationFailure(
        createApplicationError('CONFLICT', 'Simulated event failure.'),
      ),
    );
}

describe('Create Campaign application command', () => {
  it('creates and persists a draft campaign', async () => {
    const campaign = await createFixture();

    expect(campaign).toMatchObject({
      name: 'Example Campaign',
      approach: 'hybrid',
      status: 'draft',
      revision: 1,
    });

    expect(await system.dependencies.campaigns.getById(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });
  });

  it('uses the injected clock', async () => {
    const campaign = await createFixture();

    expect(campaign.createdAt).toBe(system.dependencies.clock.now());
    expect(campaign.updatedAt).toBe(campaign.createdAt);
  });

  it('generates distinct campaign identifiers', async () => {
    const first = await createFixture();
    const second = await createFixture();

    expect(first.id).not.toBe(second.id);
  });

  it('normalizes campaign input through the domain', async () => {
    const result = await create({ name: '  Normalized Name  ' });

    expect(result).toMatchObject({
      ok: true,
      value: { name: 'Normalized Name' },
    });
  });

  it('records exactly one creation event', async () => {
    const campaign = await createFixture();

    expect(await eventsFor(campaign.id)).toEqual([
      expect.objectContaining({
        type: 'campaign.created',
        campaignId: campaign.id,
        payload: {
          name: campaign.name,
          approach: campaign.approach,
          status: 'draft',
          revision: 1,
        },
      }),
    ]);
  });

  it('preserves operation identity in the event', async () => {
    const context = system.dependencies.executionContexts.create();

    const result = await system.createHandler.execute(
      createCommand('campaign.create', {
        name: 'Operation Test',
        approach: 'authored' as const,
      }),
      context,
    );

    if (!result.ok) {
      throw new Error(result.error.message);
    }

    expect(await eventsFor(result.value.id)).toEqual([
      expect.objectContaining({
        operationId: context.operationId,
      }),
    ]);
  });

  it('rejects invalid domain input without writing records', async () => {
    expect(await create({ name: '' })).toMatchObject({
      ok: false,
      error: { code: 'DOMAIN_ERROR' },
    });

    expect(await system.dependencies.database.campaigns.count()).toBe(0);
    expect(await system.dependencies.database.campaignEvents.count()).toBe(0);
  });

  it('rolls back creation when event persistence fails', async () => {
    failEventAppend();

    expect(await create()).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await system.dependencies.database.campaigns.count()).toBe(0);
    expect(await system.dependencies.database.campaignEvents.count()).toBe(0);
  });

  it('does not append events after repository failure', async () => {
    vi.spyOn(system.dependencies.campaigns, 'create').mockResolvedValue(
      applicationFailure(
        createApplicationError('CONFLICT', 'Simulated duplicate.'),
      ),
    );

    const append = vi.spyOn(system.dependencies.campaignEvents, 'append');

    expect((await create()).ok).toBe(false);
    expect(append).not.toHaveBeenCalled();
  });
});

describe('Update Campaign application command', () => {
  it('persists edited details and increments revision', async () => {
    const campaign = await createFixture();

    const result = await update(campaign, {
      name: 'Updated Campaign',
    });

    expect(result).toMatchObject({
      ok: true,
      value: {
        id: campaign.id,
        name: 'Updated Campaign',
        revision: 2,
        status: 'draft',
      },
    });

    expect(await system.dependencies.campaigns.getById(campaign.id)).toEqual(
      result,
    );
  });

  it('records the changed fields and revisions', async () => {
    const campaign = await createFixture();

    await update(campaign, {
      name: 'New name',
      notes: 'New notes',
    });

    const events = await eventsFor(campaign.id);

    expect(events).toHaveLength(2);

    expect(events).toContainEqual(
      expect.objectContaining({
        type: 'campaign.updated',
        payload: {
          previousRevision: 1,
          revision: 2,
          changedFields: ['name', 'notes'],
        },
      }),
    );
  });

  it('preserves creation time and updates modification time', async () => {
    const campaign = await createFixture();

    system.dependencies.clock.set('2026-01-02T00:00:00.000Z');

    expect(await update(campaign, {})).toMatchObject({
      ok: true,
      value: {
        createdAt: campaign.createdAt,
        updatedAt: system.dependencies.clock.now(),
      },
    });
  });

  it('records empty edits consistently with domain behavior', async () => {
    const campaign = await createFixture();

    expect(await update(campaign, {})).toMatchObject({
      ok: true,
      value: { revision: 2 },
    });

    expect(await eventsFor(campaign.id)).toContainEqual(
      expect.objectContaining({
        type: 'campaign.updated',
        payload: {
          previousRevision: 1,
          revision: 2,
          changedFields: [],
        },
      }),
    );
  });

  it('rejects stale revisions without appending an event', async () => {
    const campaign = await createFixture();

    await update(campaign, { name: 'First update' });

    expect(await update(campaign, { name: 'Stale update' })).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await eventsFor(campaign.id)).toHaveLength(2);
  });

  it('rejects invalid expected revisions', async () => {
    const campaign = await createFixture();

    expect(await update(campaign, {}, 0)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await eventsFor(campaign.id)).toHaveLength(1);
  });

  it('reports a missing campaign', async () => {
    const campaign = await createFixture();

    const missing = {
      ...campaign,
      id: system.dependencies.ids.generate('campaign'),
    };

    expect(await update(missing, {})).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('rejects invalid edits without modifying storage', async () => {
    const campaign = await createFixture();

    expect(await update(campaign, { name: '' })).toMatchObject({
      ok: false,
      error: { code: 'DOMAIN_ERROR' },
    });

    expect(await system.dependencies.campaigns.getById(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });

    expect(await eventsFor(campaign.id)).toHaveLength(1);
  });

  it('rejects editing an archived campaign', async () => {
    const campaign = await createFixture();

    const archived = archiveCampaign(campaign, system.dependencies.clock.now());

    if (!archived.ok) {
      throw new Error(archived.error.message);
    }

    expect(
      await system.dependencies.campaigns.update(archived.value, 1),
    ).toMatchObject({ ok: true });

    expect(await update(archived.value, {})).toMatchObject({
      ok: false,
      error: {
        code: 'DOMAIN_ERROR',
        domainError: { code: 'INVALID_STATE' },
      },
    });

    expect(await eventsFor(campaign.id)).toHaveLength(1);
  });

  it('rolls back edits when event persistence fails', async () => {
    const campaign = await createFixture();

    failEventAppend();

    expect(await update(campaign, { name: 'Rolled back' })).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await system.dependencies.campaigns.getById(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });

    expect(await eventsFor(campaign.id)).toHaveLength(1);
  });

  it('permits only one concurrent edit from the same revision', async () => {
    const campaign = await createFixture();

    const results = await Promise.all([
      update(campaign, { name: 'Writer A' }),
      update(campaign, { name: 'Writer B' }),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);

    expect(results.filter((result) => !result.ok)).toEqual([
      expect.objectContaining({
        error: expect.objectContaining({ code: 'CONFLICT' }),
      }),
    ]);

    expect(await eventsFor(campaign.id)).toHaveLength(2);
  });
});
