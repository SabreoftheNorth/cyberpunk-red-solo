import { describe, expect, it } from 'vitest';

import {
  createExecutionContext,
  withCampaignContext,
  ExecutionContextFactory,
} from '@application/shared/index';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';

function createFixture() {
  const clock = new FixedClock();
  const ids = new SequentialIdGenerator();

  const factory = new ExecutionContextFactory({
    clock,
    ids,
  });

  return {
    clock,
    ids,
    factory,
  };
}

describe('Execution context', () => {
  it('creates an operation context', () => {
    const { clock, ids } = createFixture();

    const operationId = ids.generate('operation');

    expect(createExecutionContext(operationId, clock.now())).toEqual({
      operationId,
      requestedAt: clock.now(),
    });
  });

  it('creates campaign-specific contexts', () => {
    const { ids, factory } = createFixture();

    const context = factory.create();
    const campaignId = ids.generate('campaign');

    expect(withCampaignContext(context, campaignId)).toEqual({
      ...context,
      campaignId,
    });
  });

  it('does not mutate the original context', () => {
    const { ids, factory } = createFixture();

    const context = factory.create();

    withCampaignContext(context, ids.generate('campaign'));

    expect(context).not.toHaveProperty('campaignId');
  });

  it('generates distinct operation identifiers', () => {
    const { factory } = createFixture();

    expect(factory.create().operationId).not.toBe(factory.create().operationId);
  });

  it('uses the supplied clock', () => {
    const { clock, factory } = createFixture();

    expect(factory.create().requestedAt).toBe(clock.now());
  });

  it('uses updated clock values', () => {
    const { clock, factory } = createFixture();

    clock.set('2026-01-02T00:00:00.000Z');

    expect(factory.create().requestedAt).toBe('2026-01-02T00:00:00.000Z');
  });

  it('creates campaign contexts through the factory', () => {
    const { ids, factory } = createFixture();

    const campaignId = ids.generate('campaign');

    expect(factory.createForCampaign(campaignId).campaignId).toBe(campaignId);
  });
});
