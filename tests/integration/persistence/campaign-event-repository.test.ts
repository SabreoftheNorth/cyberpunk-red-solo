import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  createTestDatabase,
  createEventFixture,
} from '../../fixtures/persistence-fixtures';

import { DexieCampaignEventRepository } from '@infrastructure/persistence/repositories/dexie-campaign-event-repository';

import type { SoloDatabase } from '@infrastructure/persistence/database/solo-database';

import type { CampaignEvent } from '@application/events/campaign-event';

import type { CampaignId } from '@domain/shared/entity-id';

let database: SoloDatabase;

let repository: DexieCampaignEventRepository;

beforeEach(async () => {
  database = createTestDatabase();

  await database.open();

  repository = new DexieCampaignEventRepository(database);
});

afterEach(async () => {
  database.close();

  await database.delete();
});

describe('Campaign event repository', () => {
  it('persists valid campaign events', async () => {
    const event = createEventFixture().createEvent();

    expect((await repository.append(event)).ok).toBe(true);

    expect(await database.campaignEvents.get(event.id)).toEqual(event);
  });

  it('retrieves campaign events', async () => {
    const fixture = createEventFixture();

    const event = fixture.createEvent();

    await repository.append(event);

    expect(await repository.listByCampaign(fixture.campaignId)).toEqual({
      ok: true,
      value: [event],
    });
  });

  it('returns empty event collections', async () => {
    const fixture = createEventFixture();

    expect(await repository.listByCampaign(fixture.campaignId)).toEqual({
      ok: true,
      value: [],
    });
  });

  it('prevents duplicate event identifiers', async () => {
    const event = createEventFixture().createEvent();

    await repository.append(event);

    expect(await repository.append(event)).toMatchObject({
      ok: false,
      error: {
        code: 'CONFLICT',
      },
    });

    expect(await database.campaignEvents.count()).toBe(1);
  });

  it('does not overwrite existing events', async () => {
    const event = createEventFixture().createEvent('Original');

    await repository.append(event);

    await repository.append({
      ...event,
      payload: {
        name: 'Modified',
      },
    });

    expect(await database.campaignEvents.get(event.id)).toEqual(event);
  });

  it('isolates events by campaign', async () => {
    const fixture = createEventFixture();

    const first = fixture.createEvent();

    const secondCampaignId = fixture.ids.generate('campaign');

    const second = {
      ...fixture.createEvent(),
      campaignId: secondCampaignId,
    };

    await repository.append(first);
    await repository.append(second);

    expect(await repository.listByCampaign(fixture.campaignId)).toEqual({
      ok: true,
      value: [first],
    });

    expect(await repository.listByCampaign(secondCampaignId)).toEqual({
      ok: true,
      value: [second],
    });
  });

  it('sorts events chronologically', async () => {
    const fixture = createEventFixture();

    const earlier = fixture.createEvent();

    fixture.clock.set('2026-01-02T00:00:00.000Z');

    const later = fixture.createEvent();

    await repository.append(later);
    await repository.append(earlier);

    expect(await repository.listByCampaign(fixture.campaignId)).toEqual({
      ok: true,
      value: [earlier, later],
    });
  });

  it('uses deterministic ordering for equal timestamps', async () => {
    const fixture = createEventFixture();

    const first = fixture.createEvent();
    const second = fixture.createEvent();

    await repository.append(second);
    await repository.append(first);

    expect(await repository.listByCampaign(fixture.campaignId)).toEqual({
      ok: true,
      value: [first, second],
    });
  });

  it('rejects invalid events before persistence', async () => {
    const event = createEventFixture().createEvent();

    const invalid = {
      ...event,
      type: 'invalid',
    };

    expect(await repository.append(invalid)).toMatchObject({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
      },
    });

    expect(await database.campaignEvents.count()).toBe(0);
  });

  it('rejects invalid campaign identifiers', async () => {
    expect(
      await repository.listByCampaign('invalid' as CampaignId),
    ).toMatchObject({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
      },
    });
  });

  it('reports corrupted stored records', async () => {
    const fixture = createEventFixture();

    const event = fixture.createEvent();

    await database.campaignEvents.add({
      ...event,
      type: 'invalid',
    } as CampaignEvent);

    expect(await repository.listByCampaign(fixture.campaignId)).toMatchObject({
      ok: false,
      error: {
        code: 'PERSISTENCE_ERROR',
      },
    });
  });

  it('persists a snapshot of the event payload', async () => {
    const event = createEventFixture().createEvent();

    const payload = {
      name: 'Original',
    };

    await repository.append({
      ...event,
      payload,
    });

    payload.name = 'Modified';

    expect((await database.campaignEvents.get(event.id))?.payload).toEqual({
      name: 'Original',
    });
  });
});
