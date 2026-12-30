import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';

import {
  DexieWorkspaceSelectionRepository,
  SELECTED_CAMPAIGN_KEY,
} from '@infrastructure/persistence/repositories/dexie-workspace-selection-repository';

import type { CampaignId, Timestamp } from '@domain/shared';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

let database: SoloDatabase;
let repository: DexieWorkspaceSelectionRepository;
let clock: FixedClock;
let ids: SequentialIdGenerator;

beforeEach(async () => {
  database = new SoloDatabase(`selection-${crypto.randomUUID()}`);
  await database.open();

  repository = new DexieWorkspaceSelectionRepository(database);
  clock = new FixedClock();
  ids = new SequentialIdGenerator();
});

afterEach(async () => {
  database.close();
  await Dexie.delete(database.name);
});

describe('Workspace selection persistence', () => {
  it('returns null when no selection exists', async () => {
    expect(await repository.getSelectedCampaignId()).toEqual({
      ok: true,
      value: null,
    });
  });

  it('persists a selected campaign identifier', async () => {
    const id = ids.generate('campaign');

    expect(
      await repository.setSelectedCampaignId(id, clock.now()),
    ).toMatchObject({ ok: true });

    expect(await repository.getSelectedCampaignId()).toEqual({
      ok: true,
      value: id,
    });
  });

  it('stores valid metadata', async () => {
    const id = ids.generate('campaign');

    await repository.setSelectedCampaignId(id, clock.now());

    expect(await database.metadata.get(SELECTED_CAMPAIGN_KEY)).toEqual({
      key: SELECTED_CAMPAIGN_KEY,
      value: id,
      updatedAt: clock.now(),
    });
  });

  it('replaces the previous selection', async () => {
    const first = ids.generate('campaign');
    const second = ids.generate('campaign');

    await repository.setSelectedCampaignId(first, clock.now());
    await repository.setSelectedCampaignId(second, clock.now());

    expect(await repository.getSelectedCampaignId()).toEqual({
      ok: true,
      value: second,
    });

    expect(await database.metadata.count()).toBe(1);
  });

  it('preserves selection after reopening the database', async () => {
    const id = ids.generate('campaign');

    await repository.setSelectedCampaignId(id, clock.now());

    database.close();

    database = new SoloDatabase(database.name);
    await database.open();

    repository = new DexieWorkspaceSelectionRepository(database);

    expect(await repository.getSelectedCampaignId()).toEqual({
      ok: true,
      value: id,
    });
  });

  it('clears an existing selection', async () => {
    await repository.setSelectedCampaignId(
      ids.generate('campaign'),
      clock.now(),
    );

    expect(await repository.clearSelectedCampaignId()).toMatchObject({
      ok: true,
    });

    expect(await repository.getSelectedCampaignId()).toEqual({
      ok: true,
      value: null,
    });
  });

  it('allows repeated clearing', async () => {
    expect(await repository.clearSelectedCampaignId()).toMatchObject({
      ok: true,
    });

    expect(await repository.clearSelectedCampaignId()).toMatchObject({
      ok: true,
    });
  });

  it('preserves unrelated metadata', async () => {
    const unrelated = {
      key: 'example.setting',
      value: 'preserve',
      updatedAt: clock.now(),
    };

    await database.metadata.add(unrelated);

    await repository.setSelectedCampaignId(
      ids.generate('campaign'),
      clock.now(),
    );

    await repository.clearSelectedCampaignId();

    expect(await database.metadata.toArray()).toEqual([unrelated]);
  });

  it('rejects invalid identifiers', async () => {
    expect(
      await repository.setSelectedCampaignId(
        'invalid' as CampaignId,
        clock.now(),
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await database.metadata.count()).toBe(0);
  });

  it('rejects invalid timestamps', async () => {
    expect(
      await repository.setSelectedCampaignId(
        ids.generate('campaign'),
        'invalid' as Timestamp,
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('reports corrupted stored identifiers', async () => {
    await database.metadata.put({
      key: SELECTED_CAMPAIGN_KEY,
      value: 'invalid',
      updatedAt: clock.now(),
    });

    expect(await repository.getSelectedCampaignId()).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('reports corrupted stored timestamps', async () => {
    await database.metadata.put({
      key: SELECTED_CAMPAIGN_KEY,
      value: ids.generate('campaign'),
      updatedAt: 'invalid' as Timestamp,
    });

    expect(await repository.getSelectedCampaignId()).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });
  });

  it('recovers malformed selection through explicit clearing', async () => {
    await database.metadata.put({
      key: SELECTED_CAMPAIGN_KEY,
      value: 'invalid',
      updatedAt: clock.now(),
    });

    await repository.clearSelectedCampaignId();

    expect(await repository.getSelectedCampaignId()).toEqual({
      ok: true,
      value: null,
    });
  });
});
