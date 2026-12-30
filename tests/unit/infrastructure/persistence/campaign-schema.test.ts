import { describe, expect, it } from 'vitest';

import {
  CAMPAIGN_APPROACHES,
  CAMPAIGN_NON_ARCHIVED_STATUSES,
  CAMPAIGN_LIMITS,
  createCampaign,
  archiveCampaign,
} from '@domain/campaign';

import { parseCampaignId, parseTimestamp } from '@domain/shared';

import {
  campaignSchema,
  parseCampaign,
} from '@infrastructure/persistence/schemas/campaign.schema';

function createFixture() {
  const id = parseCampaignId('550e8400-e29b-41d4-a716-446655440000');

  const timestamp = parseTimestamp('2026-01-01T00:00:00.000Z');

  if (!id.ok || !timestamp.ok) {
    throw new Error('Invalid fixture metadata.');
  }

  const result = createCampaign(
    id.value,
    {
      name: 'Example Campaign',
      approach: 'hybrid',
      description: 'Example narrative.',
      setting: 'Time of the Red',
      settingYear: 2045,
      startingLocation: 'Example District',
      notes: 'Preparation notes.',
    },
    timestamp.value,
  );

  if (!result.ok || result.value.status !== 'draft') {
    throw new Error('Invalid campaign fixture.');
  }

  return result.value;
}

describe('Campaign persistence schema', () => {
  it('accepts a valid campaign', () => {
    const campaign = createFixture();

    expect(parseCampaign(campaign)).toEqual(campaign);
  });

  it.each(CAMPAIGN_APPROACHES)('accepts the %s approach', (approach) => {
    expect(
      campaignSchema.safeParse({
        ...createFixture(),
        approach,
      }).success,
    ).toBe(true);
  });

  it.each(CAMPAIGN_NON_ARCHIVED_STATUSES)(
    'accepts the %s lifecycle status',
    (status) => {
      expect(
        campaignSchema.safeParse({
          ...createFixture(),
          status,
        }).success,
      ).toBe(true);
    },
  );

  it.each(CAMPAIGN_NON_ARCHIVED_STATUSES)(
    'accepts a campaign archived from %s',
    (status) => {
      const campaign = createFixture();

      const archived = archiveCampaign(
        { ...campaign, status },
        campaign.updatedAt,
      );

      if (!archived.ok) {
        throw new Error('Archive fixture failed.');
      }

      expect(parseCampaign(archived.value)).toEqual(archived.value);
    },
  );

  it('accepts absent optional fields', () => {
    const campaign = createFixture();

    const record = {
      ...campaign,
      settingYear: undefined,
      startingLocation: undefined,
    };

    const parsed = parseCampaign(record);

    expect(parsed).not.toHaveProperty('settingYear');
    expect(parsed).not.toHaveProperty('startingLocation');
  });

  it('preserves narrative whitespace', () => {
    const campaign = {
      ...createFixture(),
      description: '\n  Narrative.\n',
      notes: '  Notes.  ',
    };

    expect(parseCampaign(campaign)).toEqual(campaign);
  });

  it('returns an independent object', () => {
    const campaign = createFixture();

    expect(parseCampaign(campaign)).not.toBe(campaign);
  });

  it.each([null, undefined, [], {}, 'invalid', 123])(
    'rejects invalid record %j',
    (record) => {
      expect(campaignSchema.safeParse(record).success).toBe(false);
    },
  );

  it.each([
    'id',
    'name',
    'description',
    'approach',
    'setting',
    'notes',
    'status',
    'createdAt',
    'updatedAt',
    'revision',
  ])('rejects a missing required field: %s', (field) => {
    const record: Record<string, unknown> = {
      ...createFixture(),
    };

    delete record[field];

    expect(campaignSchema.safeParse(record).success).toBe(false);
  });

  it.each([
    ['id', 'invalid'],
    ['name', ''],
    ['name', '  Unnormalized name  '],
    ['name', 'x'.repeat(CAMPAIGN_LIMITS.name + 1)],
    ['description', 123],
    ['approach', 'unsupported'],
    ['setting', '  Unnormalized setting  '],
    ['settingYear', 0],
    ['settingYear', 10000],
    ['settingYear', 2045.5],
    ['settingYear', '2045'],
    ['settingYear', null],
    ['startingLocation', ' '],
    ['startingLocation', null],
    ['notes', 'x'.repeat(CAMPAIGN_LIMITS.notes + 1)],
    ['status', 'unsupported'],
    ['createdAt', 'invalid'],
    ['updatedAt', 'invalid'],
    ['revision', 0],
    ['revision', -1],
    ['revision', 1.5],
    ['revision', Number.MAX_SAFE_INTEGER + 1],
  ])('rejects invalid %s', (field, value) => {
    expect(
      campaignSchema.safeParse({
        ...createFixture(),
        [field]: value,
      }).success,
    ).toBe(false);
  });

  it('rejects an update timestamp preceding creation', () => {
    expect(
      campaignSchema.safeParse({
        ...createFixture(),
        updatedAt: '2025-01-01T00:00:00.000Z',
      }).success,
    ).toBe(false);
  });

  it('rejects unknown properties', () => {
    expect(
      campaignSchema.safeParse({
        ...createFixture(),
        unexpected: true,
      }).success,
    ).toBe(false);
  });

  it('rejects archive metadata on a non-archived campaign', () => {
    expect(
      campaignSchema.safeParse({
        ...createFixture(),
        archivedFromStatus: 'draft',
      }).success,
    ).toBe(false);
  });

  it('rejects missing archive metadata', () => {
    expect(
      campaignSchema.safeParse({
        ...createFixture(),
        status: 'archived',
      }).success,
    ).toBe(false);
  });

  it.each(['archived', 'invalid', null, undefined])(
    'rejects invalid previous archive status %s',
    (archivedFromStatus) => {
      expect(
        campaignSchema.safeParse({
          ...createFixture(),
          status: 'archived',
          archivedFromStatus,
        }).success,
      ).toBe(false);
    },
  );

  it('supports a JSON serialization round trip', () => {
    const campaign = createFixture();

    const serialized = JSON.stringify(campaign);
    const restored: unknown = JSON.parse(serialized);

    expect(parseCampaign(restored)).toEqual(campaign);
  });

  it('throws when explicitly parsing invalid data', () => {
    expect(() => parseCampaign({})).toThrow();
  });
});
