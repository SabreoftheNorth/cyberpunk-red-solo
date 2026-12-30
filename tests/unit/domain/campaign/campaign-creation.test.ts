import { describe, expect, it } from 'vitest';

import {
  CAMPAIGN_APPROACHES,
  CAMPAIGN_LIMITS,
  createCampaign,
  validateCampaign,
} from '@domain/campaign';

import { parseCampaignId, parseTimestamp } from '@domain/shared';

import type { CampaignId, Timestamp } from '@domain/shared';

import type { CampaignApproach, CreateCampaignInput } from '@domain/campaign';

function createFixture() {
  const id = parseCampaignId('550e8400-e29b-41d4-a716-446655440000');

  const timestamp = parseTimestamp('2026-01-01T00:00:00.000Z');

  if (!id.ok || !timestamp.ok) {
    throw new Error('Invalid campaign fixture.');
  }

  const input: CreateCampaignInput = {
    name: 'Example Campaign',
    approach: 'hybrid',
  };

  return {
    id: id.value,
    timestamp: timestamp.value,
    input,
  };
}

describe('Campaign creation', () => {
  it('creates a valid draft campaign', () => {
    const { id, timestamp, input } = createFixture();

    expect(createCampaign(id, input, timestamp)).toEqual({
      ok: true,
      value: {
        id,
        name: input.name,
        approach: input.approach,
        description: '',
        setting: '',
        notes: '',
        status: 'draft',
        createdAt: timestamp,
        updatedAt: timestamp,
        revision: 1,
      },
    });
  });

  it('accepts complete descriptive information', () => {
    const { id, timestamp, input } = createFixture();

    const details = {
      ...input,
      description: 'An independent adventure.',
      setting: 'Time of the Red',
      settingYear: 2045,
      startingLocation: 'Example District',
      notes: 'Preparation notes.',
    };

    const result = createCampaign(id, details, timestamp);

    expect(result).toEqual({
      ok: true,
      value: {
        ...details,
        id,
        status: 'draft',
        createdAt: timestamp,
        updatedAt: timestamp,
        revision: 1,
      },
    });
  });

  it.each(CAMPAIGN_APPROACHES)(
    'creates a campaign with the %s approach',
    (approach) => {
      const { id, timestamp, input } = createFixture();

      expect(createCampaign(id, { ...input, approach }, timestamp).ok).toBe(
        true,
      );
    },
  );

  it('normalizes short descriptive fields', () => {
    const { id, timestamp, input } = createFixture();

    const result = createCampaign(
      id,
      {
        ...input,
        name: '  Example Campaign  ',
        setting: '  Custom Setting  ',
        startingLocation: '  Example District  ',
      },
      timestamp,
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        name: 'Example Campaign',
        setting: 'Custom Setting',
        startingLocation: 'Example District',
      },
    });
  });

  it('preserves narrative whitespace', () => {
    const { id, timestamp, input } = createFixture();

    const description = '\n  First paragraph.\n';
    const notes = '  Preparation notes.  ';

    expect(
      createCampaign(id, { ...input, description, notes }, timestamp),
    ).toMatchObject({
      ok: true,
      value: { description, notes },
    });
  });

  it('omits unspecified optional fields', () => {
    const { id, timestamp, input } = createFixture();

    const result = createCampaign(id, input, timestamp);

    if (!result.ok) {
      throw new Error('Campaign creation failed.');
    }

    expect(result.value).not.toHaveProperty('settingYear');
    expect(result.value).not.toHaveProperty('startingLocation');
    expect(result.value).not.toHaveProperty('archivedFromStatus');
  });

  it.each(['', ' ', '\n\t'])('rejects blank campaign names', (name) => {
    const { id, timestamp, input } = createFixture();

    expect(createCampaign(id, { ...input, name }, timestamp).ok).toBe(false);
  });

  it('rejects excessive campaign name length', () => {
    const { id, timestamp, input } = createFixture();

    expect(
      createCampaign(
        id,
        {
          ...input,
          name: 'x'.repeat(CAMPAIGN_LIMITS.name + 1),
        },
        timestamp,
      ).ok,
    ).toBe(false);
  });

  it('rejects unsupported campaign approaches', () => {
    const { id, timestamp, input } = createFixture();

    expect(
      createCampaign(
        id,
        {
          ...input,
          approach: 'invalid' as CampaignApproach,
        },
        timestamp,
      ).ok,
    ).toBe(false);
  });

  it.each([0, -1, 10000, 2045.5, Number.NaN])(
    'rejects invalid setting year %s',
    (settingYear) => {
      const { id, timestamp, input } = createFixture();

      expect(createCampaign(id, { ...input, settingYear }, timestamp).ok).toBe(
        false,
      );
    },
  );

  it('rejects invalid campaign identifiers', () => {
    const { timestamp, input } = createFixture();

    expect(
      createCampaign('invalid' as CampaignId, input, timestamp),
    ).toMatchObject({
      ok: false,
      error: { code: 'INVALID_IDENTIFIER' },
    });
  });

  it('rejects invalid creation timestamps', () => {
    const { id, input } = createFixture();

    expect(createCampaign(id, input, 'invalid' as Timestamp)).toMatchObject({
      ok: false,
      error: { code: 'INVALID_TIMESTAMP' },
    });
  });

  it('does not mutate creation input', () => {
    const { id, timestamp, input } = createFixture();

    const frozen = Object.freeze({
      ...input,
      name: '  Example Campaign  ',
    });

    createCampaign(id, frozen, timestamp);

    expect(frozen.name).toBe('  Example Campaign  ');
  });

  it('produces an entity accepted by domain validation', () => {
    const { id, timestamp, input } = createFixture();

    const result = createCampaign(id, input, timestamp);

    if (!result.ok) {
      throw new Error('Campaign creation failed.');
    }

    expect(validateCampaign(result.value).ok).toBe(true);
  });

  it('allows independent campaigns with identical names', () => {
    const { id, timestamp, input } = createFixture();

    const secondId = parseCampaignId('550e8400-e29b-41d4-a716-446655440001');

    if (!secondId.ok) {
      throw new Error('Invalid second identifier.');
    }

    const first = createCampaign(id, input, timestamp);
    const second = createCampaign(secondId.value, input, timestamp);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first).not.toEqual(second);
  });
});
