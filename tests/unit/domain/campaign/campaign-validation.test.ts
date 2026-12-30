import { describe, expect, it } from 'vitest';

import {
  CAMPAIGN_APPROACHES,
  CAMPAIGN_LIMITS,
  CAMPAIGN_NON_ARCHIVED_STATUSES,
  validateCampaign,
  validateCampaignDetails,
} from '@domain/campaign';

import {
  createEntityMetadata,
  parseCampaignId,
  parseTimestamp,
} from '@domain/shared';

import type {
  Campaign,
  CampaignApproach,
  CampaignDetails,
} from '@domain/campaign';

function createDetails(): CampaignDetails {
  return {
    name: 'Example Campaign',
    description: 'An independent campaign.',
    approach: 'hybrid',
    setting: 'Time of the Red',
    settingYear: 2045,
    startingLocation: 'Example District',
    notes: '',
  };
}

function createFixture(): Campaign & { readonly status: 'draft' } {
  const id = parseCampaignId('550e8400-e29b-41d4-a716-446655440000');

  const timestamp = parseTimestamp('2026-01-01T00:00:00.000Z');

  if (!id.ok || !timestamp.ok) {
    throw new Error('Invalid campaign fixture.');
  }

  const metadata = createEntityMetadata(id.value, timestamp.value);

  if (!metadata.ok) {
    throw new Error('Invalid campaign metadata.');
  }

  return {
    ...metadata.value,
    ...createDetails(),
    status: 'draft',
  };
}

describe('Campaign detail validation', () => {
  it('accepts valid campaign details', () => {
    const details = createDetails();

    expect(validateCampaignDetails(details)).toEqual({
      ok: true,
      value: details,
    });
  });

  it.each(CAMPAIGN_APPROACHES)('accepts the %s approach', (approach) => {
    expect(
      validateCampaignDetails({
        ...createDetails(),
        approach,
      }).ok,
    ).toBe(true);
  });

  it('rejects unsupported approaches', () => {
    expect(
      validateCampaignDetails({
        ...createDetails(),
        approach: 'unsupported' as CampaignApproach,
      }).ok,
    ).toBe(false);
  });

  it.each(['', ' ', '\n\t'])('rejects empty campaign names', (name) => {
    expect(
      validateCampaignDetails({
        ...createDetails(),
        name,
      }).ok,
    ).toBe(false);
  });

  it('normalizes descriptive identifiers', () => {
    const result = validateCampaignDetails({
      ...createDetails(),
      name: '  Example Campaign  ',
      setting: '  Time of the Red  ',
      startingLocation: '  Example District  ',
    });

    expect(result).toEqual({
      ok: true,
      value: createDetails(),
    });
  });

  it('preserves narrative whitespace', () => {
    const details = {
      ...createDetails(),
      description: '  First paragraph.\n\nSecond paragraph.  ',
      notes: '\n  Session preparation.\n',
    };

    expect(validateCampaignDetails(details)).toEqual({
      ok: true,
      value: details,
    });
  });

  it.each([
    ['name', CAMPAIGN_LIMITS.name],
    ['description', CAMPAIGN_LIMITS.description],
    ['setting', CAMPAIGN_LIMITS.setting],
    ['startingLocation', CAMPAIGN_LIMITS.startingLocation],
    ['notes', CAMPAIGN_LIMITS.notes],
  ] as const)('accepts the maximum length for %s', (field, limit) => {
    expect(
      validateCampaignDetails({
        ...createDetails(),
        [field]: 'x'.repeat(limit),
      }).ok,
    ).toBe(true);
  });

  it.each([
    ['name', CAMPAIGN_LIMITS.name],
    ['description', CAMPAIGN_LIMITS.description],
    ['setting', CAMPAIGN_LIMITS.setting],
    ['startingLocation', CAMPAIGN_LIMITS.startingLocation],
    ['notes', CAMPAIGN_LIMITS.notes],
  ] as const)('rejects excessive length for %s', (field, limit) => {
    expect(
      validateCampaignDetails({
        ...createDetails(),
        [field]: 'x'.repeat(limit + 1),
      }).ok,
    ).toBe(false);
  });

  it.each([1, 2020, 2045, 2077, 9999])(
    'accepts setting year %s',
    (settingYear) => {
      expect(
        validateCampaignDetails({
          ...createDetails(),
          settingYear,
        }).ok,
      ).toBe(true);
    },
  );

  it.each([0, -1, 2045.5, 10000, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid setting year %s',
    (settingYear) => {
      expect(
        validateCampaignDetails({
          ...createDetails(),
          settingYear,
        }).ok,
      ).toBe(false);
    },
  );

  it('supports absent optional fields', () => {
    const details: CampaignDetails = {
      name: 'Untitled Adventure',
      description: '',
      approach: 'emergent',
      setting: '',
      notes: '',
    };

    expect(validateCampaignDetails(details)).toEqual({
      ok: true,
      value: details,
    });
  });

  it('rejects a blank supplied starting location', () => {
    expect(
      validateCampaignDetails({
        ...createDetails(),
        startingLocation: '   ',
      }).ok,
    ).toBe(false);
  });

  it('does not mutate the original input', () => {
    const details = Object.freeze({
      ...createDetails(),
      name: '  Example Campaign  ',
    });

    validateCampaignDetails(details);

    expect(details.name).toBe('  Example Campaign  ');
  });
});

describe('Campaign entity validation', () => {
  it.each(CAMPAIGN_NON_ARCHIVED_STATUSES)(
    'accepts a valid %s campaign',
    (status) => {
      const campaign: Campaign = {
        ...createFixture(),
        status,
      };

      expect(validateCampaign(campaign).ok).toBe(true);
    },
  );

  it.each(CAMPAIGN_NON_ARCHIVED_STATUSES)(
    'accepts a campaign archived from %s',
    (archivedFromStatus) => {
      const campaign: Campaign = {
        ...createFixture(),
        status: 'archived',
        archivedFromStatus,
      };

      expect(validateCampaign(campaign).ok).toBe(true);
    },
  );

  it('rejects an archived campaign without its previous status', () => {
    const campaign = {
      ...createFixture(),
      status: 'archived',
    } as Campaign;

    expect(validateCampaign(campaign).ok).toBe(false);
  });

  it('rejects an invalid previous archive status', () => {
    const campaign = {
      ...createFixture(),
      status: 'archived',
      archivedFromStatus: 'archived',
    } as unknown as Campaign;

    expect(validateCampaign(campaign).ok).toBe(false);
  });

  it('rejects archive metadata on an active campaign', () => {
    const campaign = {
      ...createFixture(),
      status: 'active',
      archivedFromStatus: 'draft',
    } as unknown as Campaign;

    expect(validateCampaign(campaign).ok).toBe(false);
  });

  it('rejects unsupported lifecycle states', () => {
    const campaign = {
      ...createFixture(),
      status: 'unsupported',
    } as unknown as Campaign;

    expect(validateCampaign(campaign).ok).toBe(false);
  });

  it('rejects invalid entity revisions', () => {
    expect(
      validateCampaign({
        ...createFixture(),
        revision: 0,
      }).ok,
    ).toBe(false);
  });

  it('rejects non-normalized stored campaign names', () => {
    expect(
      validateCampaign({
        ...createFixture(),
        name: '  Example Campaign  ',
      }).ok,
    ).toBe(false);
  });

  it('preserves the original valid campaign', () => {
    const campaign = Object.freeze(createFixture());

    expect(validateCampaign(campaign)).toEqual({
      ok: true,
      value: campaign,
    });
  });
});
