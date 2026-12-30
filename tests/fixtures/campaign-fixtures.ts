import { createCampaign, updateCampaign } from '@domain/campaign';

import type {
  Campaign,
  CreateCampaignInput,
  UpdateCampaignInput,
} from '@domain/campaign';

import { FixedClock, SequentialIdGenerator } from './application-dependencies';

export function createCampaignFixtures() {
  const clock = new FixedClock();
  const ids = new SequentialIdGenerator();

  function create(
    input: Partial<CreateCampaignInput> = {},
  ): Campaign & { readonly status: 'draft' } {
    const result = createCampaign(
      ids.generate('campaign'),
      {
        name: 'Example Campaign',
        approach: 'hybrid',
        ...input,
      },
      clock.now(),
    );

    if (!result.ok) {
      throw new Error(result.error.message);
    }

    if (result.value.status !== 'draft') {
      throw new Error('Expected a draft campaign.');
    }

    return {
      ...result.value,
      status: 'draft',
    };
  }

  function update(campaign: Campaign, input: UpdateCampaignInput): Campaign {
    const result = updateCampaign(campaign, input, clock.now());

    if (!result.ok) {
      throw new Error(result.error.message);
    }

    return result.value;
  }

  return {
    clock,
    ids,
    create,
    update,
  };
}
