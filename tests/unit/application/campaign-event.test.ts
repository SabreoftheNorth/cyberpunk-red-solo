import { describe, expect, it } from 'vitest';

import {
  CampaignEventFactory,
  CAMPAIGN_EVENT_SCHEMA_VERSION,
} from '@application/events/index';

import type { JsonObject } from '@application/events/index';

import { ExecutionContextFactory } from '@application/shared/index';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

function createFixture() {
  const clock = new FixedClock();
  const ids = new SequentialIdGenerator();

  const contextFactory = new ExecutionContextFactory({
    clock,
    ids,
  });

  const factory = new CampaignEventFactory({
    clock,
    ids,
  });

  const campaignId = ids.generate('campaign');

  const context = contextFactory.createForCampaign(campaignId);

  return {
    clock,
    ids,
    factory,
    context,
  };
}

describe('Campaign event factory', () => {
  it('creates campaign events', () => {
    const { factory, context } = createFixture();

    const result = factory.create(
      'example.created',
      { name: 'Example' },
      context,
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        type: 'example.created',
        payload: {
          name: 'Example',
        },
      },
    });
  });

  it('includes the event schema version', () => {
    const { factory, context } = createFixture();

    expect(factory.create('example.created', {}, context)).toMatchObject({
      ok: true,
      value: {
        schemaVersion: CAMPAIGN_EVENT_SCHEMA_VERSION,
      },
    });
  });

  it('preserves campaign ownership', () => {
    const { factory, context } = createFixture();

    expect(factory.create('example.created', {}, context)).toMatchObject({
      ok: true,
      value: {
        campaignId: context.campaignId,
      },
    });
  });

  it('preserves the operation identifier', () => {
    const { factory, context } = createFixture();

    expect(factory.create('example.created', {}, context)).toMatchObject({
      ok: true,
      value: {
        operationId: context.operationId,
      },
    });
  });

  it('uses the current event timestamp', () => {
    const { clock, factory, context } = createFixture();

    clock.set('2026-01-02T00:00:00.000Z');

    expect(factory.create('example.created', {}, context)).toMatchObject({
      ok: true,
      value: {
        occurredAt: clock.now(),
      },
    });
  });

  it('generates distinct event identifiers', () => {
    const { factory, context } = createFixture();

    const first = factory.create('example.created', {}, context);

    const second = factory.create('example.created', {}, context);

    if (!first.ok || !second.ok) {
      throw new Error('Event creation failed.');
    }

    expect(first.value.id).not.toBe(second.value.id);
  });

  it.each([
    '',
    'created',
    '.created',
    'example.',
    'Example.created',
    'example created',
    'example..created',
    'example_created',
  ])('rejects invalid event type: %s', (type) => {
    const { factory, context } = createFixture();

    expect(factory.create(type, {}, context)).toMatchObject({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
      },
    });
  });

  it('supports nested event namespaces', () => {
    const { factory, context } = createFixture();

    expect(factory.create('example.object.created', {}, context).ok).toBe(true);
  });

  it('rejects invalid event payloads', () => {
    const { factory, context } = createFixture();

    const invalidPayload = {
      value: undefined,
    } as unknown as JsonObject;

    expect(
      factory.create('example.created', invalidPayload, context),
    ).toMatchObject({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
      },
    });
  });

  it('supports JSON serialization', () => {
    const { factory, context } = createFixture();

    const result = factory.create(
      'example.created',
      {
        name: 'Example',
        values: [1, 2, 3],
      },
      context,
    );

    if (!result.ok) {
      throw new Error('Event creation failed.');
    }

    expect(JSON.parse(JSON.stringify(result.value))).toEqual(result.value);
  });
});
