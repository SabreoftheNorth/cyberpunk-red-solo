import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';

import type { ApplicationDependencies } from '@composition/create-dependencies';

import {
  createCampaign,
  updateCampaign,
  archiveCampaign,
} from '@domain/campaign';

import type { Campaign } from '@domain/campaign';

import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

let dependencies: ApplicationDependencies;
let databaseName: string;

beforeEach(async () => {
  databaseName = `campaign-composition-${crypto.randomUUID()}`;

  dependencies = createDependencies(databaseName);

  await dependencies.database.open();
});

afterEach(async () => {
  dependencies.database.close();

  await Dexie.delete(databaseName);
});

function createFixture(): Campaign {
  const result = createCampaign(
    dependencies.ids.generate('campaign'),
    {
      name: 'Composition Campaign',
      approach: 'hybrid',
    },
    dependencies.clock.now(),
  );

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

async function insertFixture(): Promise<Campaign> {
  const campaign = createFixture();

  const result = await dependencies.campaigns.create(campaign);

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return campaign;
}

function createEvent(campaign: Campaign) {
  const context = dependencies.executionContexts.createForCampaign(campaign.id);

  const result = dependencies.eventFactory.create(
    'campaign.created',
    { name: campaign.name },
    context,
  );

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

describe('Production campaign persistence', () => {
  it('exposes the campaign repository', () => {
    expect(dependencies.campaigns).toBeDefined();
  });

  it('uses the production database', async () => {
    const campaign = await insertFixture();

    expect(await dependencies.database.campaigns.get(campaign.id)).toEqual(
      campaign,
    );
  });

  it('persists campaigns across dependency recreation', async () => {
    const campaign = await insertFixture();

    dependencies.database.close();

    dependencies = createDependencies(databaseName);

    await dependencies.database.open();

    expect(await dependencies.campaigns.getById(campaign.id)).toEqual({
      ok: true,
      value: campaign,
    });
  });

  it('isolates separate database instances', async () => {
    const campaign = await insertFixture();

    const otherName = `campaign-isolation-${crypto.randomUUID()}`;

    const other = createDependencies(otherName);

    try {
      await other.database.open();

      expect(await other.campaigns.getById(campaign.id)).toMatchObject({
        ok: false,
        error: { code: 'NOT_FOUND' },
      });
    } finally {
      other.database.close();
      await Dexie.delete(otherName);
    }
  });

  it('persists archived campaigns across reopening', async () => {
    const campaign = await insertFixture();

    const archived = archiveCampaign(campaign, dependencies.clock.now());

    if (!archived.ok) {
      throw new Error(archived.error.message);
    }

    expect(
      await dependencies.campaigns.update(archived.value, campaign.revision),
    ).toMatchObject({ ok: true });

    dependencies.database.close();

    dependencies = createDependencies(databaseName);

    await dependencies.database.open();

    expect(await dependencies.campaigns.getById(campaign.id)).toEqual({
      ok: true,
      value: archived.value,
    });
  });
});

describe('Campaign transaction integration', () => {
  it('commits campaign creation and event together', async () => {
    const campaign = createFixture();
    const event = createEvent(campaign);

    const result = await dependencies.transaction.run(async () => {
      const created = await dependencies.campaigns.create(campaign);

      if (!created.ok) {
        return created;
      }

      return dependencies.campaignEvents.append(event);
    });

    expect(result.ok).toBe(true);

    expect(await dependencies.database.campaigns.get(campaign.id)).toEqual(
      campaign,
    );

    expect(await dependencies.database.campaignEvents.get(event.id)).toEqual(
      event,
    );
  });

  it('rolls back campaign creation after a later failure', async () => {
    const campaign = createFixture();

    const result = await dependencies.transaction.run(async () => {
      const created = await dependencies.campaigns.create(campaign);

      if (!created.ok) {
        return created;
      }

      return applicationFailure(
        createApplicationError('CONFLICT', 'Simulated transaction failure.'),
      );
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await dependencies.database.campaigns.count()).toBe(0);
  });

  it('rolls back both campaign and event writes', async () => {
    const campaign = createFixture();
    const event = createEvent(campaign);

    const result = await dependencies.transaction.run(async () => {
      const created = await dependencies.campaigns.create(campaign);

      if (!created.ok) {
        return created;
      }

      const appended = await dependencies.campaignEvents.append(event);

      if (!appended.ok) {
        return appended;
      }

      return applicationFailure(
        createApplicationError('CONFLICT', 'Simulated final failure.'),
      );
    });

    expect(result.ok).toBe(false);

    expect(await dependencies.database.campaigns.count()).toBe(0);

    expect(await dependencies.database.campaignEvents.count()).toBe(0);
  });

  it('rolls back campaign creation when event insertion conflicts', async () => {
    const campaign = createFixture();
    const event = createEvent(campaign);

    expect(await dependencies.campaignEvents.append(event)).toMatchObject({
      ok: true,
    });

    const result = await dependencies.transaction.run(async () => {
      const created = await dependencies.campaigns.create(campaign);

      if (!created.ok) {
        return created;
      }

      return dependencies.campaignEvents.append(event);
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await dependencies.database.campaigns.count()).toBe(0);

    expect(await dependencies.database.campaignEvents.count()).toBe(1);
  });

  it('supports revision-checked updates inside a transaction', async () => {
    const campaign = await insertFixture();

    const updated = updateCampaign(
      campaign,
      { name: 'Updated Campaign' },
      dependencies.clock.now(),
    );

    if (!updated.ok) {
      throw new Error(updated.error.message);
    }

    const result = await dependencies.transaction.run(async () => {
      return dependencies.campaigns.update(updated.value, campaign.revision);
    });

    expect(result.ok).toBe(true);

    expect(await dependencies.database.campaigns.get(campaign.id)).toEqual(
      updated.value,
    );
  });

  it('rolls back nested repository updates', async () => {
    const campaign = await insertFixture();

    const updated = updateCampaign(
      campaign,
      { name: 'Rolled Back Campaign' },
      dependencies.clock.now(),
    );

    if (!updated.ok) {
      throw new Error(updated.error.message);
    }

    const result = await dependencies.transaction.run(async () => {
      const saved = await dependencies.campaigns.update(
        updated.value,
        campaign.revision,
      );

      if (!saved.ok) {
        return saved;
      }

      return applicationFailure(
        createApplicationError('CONFLICT', 'Simulated failure after update.'),
      );
    });

    expect(result.ok).toBe(false);

    expect(await dependencies.database.campaigns.get(campaign.id)).toEqual(
      campaign,
    );
  });

  it('rolls back campaign changes when an exception occurs', async () => {
    const campaign = createFixture();

    const result = await dependencies.transaction.run<void>(async () => {
      const created = await dependencies.campaigns.create(campaign);

      if (!created.ok) {
        return created;
      }

      throw new Error('Simulated exception.');
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await dependencies.database.campaigns.count()).toBe(0);
  });

  it('returns the successful transaction result', async () => {
    const campaign = createFixture();

    const result = await dependencies.transaction.run(async () => {
      const created = await dependencies.campaigns.create(campaign);

      if (!created.ok) {
        return created;
      }

      return applicationSuccess(campaign.id);
    });

    expect(result).toEqual({
      ok: true,
      value: campaign.id,
    });
  });
});
