import { describe, expect, it } from 'vitest';

import {
  belongsToCampaign,
  requireCampaignOwnership,
  requireSameCampaign,
  requireAllCampaignOwnership,
} from '@domain/shared/campaign-ownership';

import { parseCampaignId } from '@domain/shared/entity-id';

import type { CampaignId } from '@domain/shared/entity-id';

function campaignId(value: string) {
  const result = parseCampaignId(value);

  if (!result.ok) {
    throw new Error('Invalid campaign fixture.');
  }

  return result.value;
}

const FIRST = campaignId('550e8400-e29b-41d4-a716-446655440000');

const SECOND = campaignId('550e8400-e29b-41d4-a716-446655440001');

describe('Campaign ownership', () => {
  it('recognizes matching campaign ownership', () => {
    expect(belongsToCampaign({ campaignId: FIRST }, FIRST)).toBe(true);
  });

  it('rejects different campaign ownership', () => {
    expect(belongsToCampaign({ campaignId: FIRST }, SECOND)).toBe(false);
  });

  it('rejects invalid campaign identifiers', () => {
    expect(
      belongsToCampaign({ campaignId: FIRST }, 'invalid' as CampaignId),
    ).toBe(false);
  });

  it('preserves entities after successful ownership checks', () => {
    const entity = {
      campaignId: FIRST,
      name: 'Example entity',
    };

    expect(requireCampaignOwnership(entity, FIRST)).toEqual({
      ok: true,
      value: entity,
    });
  });

  it('returns structured ownership failures', () => {
    expect(
      requireCampaignOwnership({ campaignId: FIRST }, SECOND),
    ).toMatchObject({
      ok: false,
      error: {
        code: 'CAMPAIGN_MISMATCH',
      },
    });
  });

  it('recognizes entities sharing a campaign', () => {
    expect(
      requireSameCampaign({ campaignId: FIRST }, { campaignId: FIRST }),
    ).toEqual({
      ok: true,
      value: FIRST,
    });
  });

  it('rejects cross-campaign relationships', () => {
    expect(
      requireSameCampaign({ campaignId: FIRST }, { campaignId: SECOND }).ok,
    ).toBe(false);
  });

  it('validates collections of campaign-owned entities', () => {
    const entities = [
      { campaignId: FIRST, name: 'First' },
      { campaignId: FIRST, name: 'Second' },
    ];

    expect(requireAllCampaignOwnership(entities, FIRST)).toEqual({
      ok: true,
      value: entities,
    });
  });

  it('rejects mixed-campaign collections', () => {
    expect(
      requireAllCampaignOwnership(
        [{ campaignId: FIRST }, { campaignId: SECOND }],
        FIRST,
      ).ok,
    ).toBe(false);
  });

  it('accepts empty collections', () => {
    expect(requireAllCampaignOwnership([], FIRST)).toEqual({
      ok: true,
      value: [],
    });
  });

  it('rejects invalid campaign IDs even for empty collections', () => {
    expect(requireAllCampaignOwnership([], 'invalid' as CampaignId).ok).toBe(
      false,
    );
  });
});
