import { describe, expect, it } from 'vitest';

import {
  CAMPAIGN_LIMITS,
  CAMPAIGN_NON_ARCHIVED_STATUSES,
  createCampaign,
  updateCampaign,
  validateCampaign,
} from '@domain/campaign';

import { parseCampaignId, parseTimestamp } from '@domain/shared';

import type { Campaign } from '@domain/campaign';
import type { Timestamp } from '@domain/shared';

function createFixture() {
  const id = parseCampaignId('550e8400-e29b-41d4-a716-446655440000');

  const created = parseTimestamp('2026-01-01T00:00:00.000Z');

  const later = parseTimestamp('2026-01-02T00:00:00.000Z');

  if (!id.ok || !created.ok || !later.ok) {
    throw new Error('Invalid campaign fixture.');
  }

  const result = createCampaign(
    id.value,
    {
      name: 'Example Campaign',
      description: 'Original description.',
      approach: 'hybrid',
      setting: 'Time of the Red',
      settingYear: 2045,
      startingLocation: 'Example District',
      notes: 'Original notes.',
    },
    created.value,
  );

  if (!result.ok || result.value.status !== 'draft') {
    throw new Error('Draft campaign creation failed.');
  }

  return {
    campaign: result.value,
    later: later.value,
  };
}

describe('Campaign editing', () => {
  it('updates a single descriptive field', () => {
    const { campaign, later } = createFixture();

    expect(
      updateCampaign(campaign, { name: 'Renamed Campaign' }, later),
    ).toEqual({
      ok: true,
      value: {
        ...campaign,
        name: 'Renamed Campaign',
        updatedAt: later,
        revision: 2,
      },
    });
  });

  it('updates multiple descriptive fields', () => {
    const { campaign, later } = createFixture();

    const input = {
      name: 'New Name',
      description: 'New description.',
      approach: 'authored' as const,
      setting: 'Custom Setting',
      settingYear: 2077,
      startingLocation: 'New District',
      notes: 'New notes.',
    };

    expect(updateCampaign(campaign, input, later)).toEqual({
      ok: true,
      value: {
        ...campaign,
        ...input,
        updatedAt: later,
        revision: 2,
      },
    });
  });

  it('preserves identity and creation timestamp', () => {
    const { campaign, later } = createFixture();

    expect(updateCampaign(campaign, { name: 'New Name' }, later)).toMatchObject(
      {
        ok: true,
        value: {
          id: campaign.id,
          createdAt: campaign.createdAt,
        },
      },
    );
  });

  it('preserves omitted descriptive fields', () => {
    const { campaign, later } = createFixture();

    expect(
      updateCampaign(campaign, { notes: 'Updated notes.' }, later),
    ).toMatchObject({
      ok: true,
      value: {
        name: campaign.name,
        description: campaign.description,
        approach: campaign.approach,
        setting: campaign.setting,
        settingYear: campaign.settingYear,
        startingLocation: campaign.startingLocation,
      },
    });
  });

  it('clears the optional setting year', () => {
    const { campaign, later } = createFixture();

    const result = updateCampaign(campaign, { settingYear: null }, later);

    if (!result.ok) {
      throw new Error('Campaign editing failed.');
    }

    expect(result.value).not.toHaveProperty('settingYear');
    expect(result.value.startingLocation).toBe(campaign.startingLocation);
  });

  it('clears the optional starting location', () => {
    const { campaign, later } = createFixture();

    const result = updateCampaign(campaign, { startingLocation: null }, later);

    if (!result.ok) {
      throw new Error('Campaign editing failed.');
    }

    expect(result.value).not.toHaveProperty('startingLocation');
    expect(result.value.settingYear).toBe(campaign.settingYear);
  });

  it('clears both optional fields simultaneously', () => {
    const { campaign, later } = createFixture();

    const result = updateCampaign(
      campaign,
      {
        settingYear: null,
        startingLocation: null,
      },
      later,
    );

    if (!result.ok) {
      throw new Error('Campaign editing failed.');
    }

    expect(result.value).not.toHaveProperty('settingYear');
    expect(result.value).not.toHaveProperty('startingLocation');
  });

  it('can restore previously removed optional fields', () => {
    const { campaign, later } = createFixture();

    const cleared = updateCampaign(
      campaign,
      {
        settingYear: null,
        startingLocation: null,
      },
      later,
    );

    if (!cleared.ok) {
      throw new Error('Campaign editing failed.');
    }

    expect(
      updateCampaign(
        cleared.value,
        {
          settingYear: 2077,
          startingLocation: 'New District',
        },
        later,
      ),
    ).toMatchObject({
      ok: true,
      value: {
        settingYear: 2077,
        startingLocation: 'New District',
        revision: 3,
      },
    });
  });

  it('normalizes updated descriptive identifiers', () => {
    const { campaign, later } = createFixture();

    expect(
      updateCampaign(
        campaign,
        {
          name: '  New Name  ',
          setting: '  New Setting  ',
          startingLocation: '  New District  ',
        },
        later,
      ),
    ).toMatchObject({
      ok: true,
      value: {
        name: 'New Name',
        setting: 'New Setting',
        startingLocation: 'New District',
      },
    });
  });

  it('preserves updated narrative whitespace', () => {
    const { campaign, later } = createFixture();

    const description = '\n  New paragraph.\n';
    const notes = '  New notes.  ';

    expect(
      updateCampaign(campaign, { description, notes }, later),
    ).toMatchObject({
      ok: true,
      value: { description, notes },
    });
  });

  it('allows clearing non-required descriptive text', () => {
    const { campaign, later } = createFixture();

    expect(
      updateCampaign(
        campaign,
        {
          description: '',
          setting: '',
          notes: '',
        },
        later,
      ),
    ).toMatchObject({
      ok: true,
      value: {
        description: '',
        setting: '',
        notes: '',
      },
    });
  });

  it.each(CAMPAIGN_NON_ARCHIVED_STATUSES)(
    'permits editing a %s campaign without changing its status',
    (status) => {
      const { campaign, later } = createFixture();

      const existing: Campaign = {
        ...campaign,
        status,
      };

      expect(
        updateCampaign(existing, { name: 'Updated Name' }, later),
      ).toMatchObject({
        ok: true,
        value: { status },
      });
    },
  );

  it.each(CAMPAIGN_NON_ARCHIVED_STATUSES)(
    'rejects editing a campaign archived from %s',
    (archivedFromStatus) => {
      const { campaign, later } = createFixture();

      const archived: Campaign = {
        ...campaign,
        status: 'archived',
        archivedFromStatus,
      };

      expect(
        updateCampaign(archived, { name: 'Updated Name' }, later),
      ).toMatchObject({
        ok: false,
        error: { code: 'INVALID_STATE' },
      });
    },
  );

  it.each(['', ' ', '\n\t'])('rejects blank updated campaign names', (name) => {
    const { campaign, later } = createFixture();

    expect(updateCampaign(campaign, { name }, later).ok).toBe(false);
  });

  it('rejects excessive updated notes', () => {
    const { campaign, later } = createFixture();

    expect(
      updateCampaign(
        campaign,
        {
          notes: 'x'.repeat(CAMPAIGN_LIMITS.notes + 1),
        },
        later,
      ).ok,
    ).toBe(false);
  });

  it('rejects an invalid updated setting year', () => {
    const { campaign, later } = createFixture();

    expect(updateCampaign(campaign, { settingYear: 0 }, later).ok).toBe(false);
  });

  it('rejects a blank updated starting location', () => {
    const { campaign, later } = createFixture();

    expect(updateCampaign(campaign, { startingLocation: ' ' }, later).ok).toBe(
      false,
    );
  });

  it('rejects invalid update timestamps', () => {
    const { campaign } = createFixture();

    expect(
      updateCampaign(campaign, { name: 'New Name' }, 'invalid' as Timestamp),
    ).toMatchObject({
      ok: false,
      error: { code: 'INVALID_TIMESTAMP' },
    });
  });

  it('rejects timestamps earlier than the previous update', () => {
    const { campaign, later } = createFixture();

    const existing = {
      ...campaign,
      updatedAt: later,
    };

    expect(
      updateCampaign(existing, { name: 'New Name' }, campaign.createdAt),
    ).toMatchObject({
      ok: false,
      error: { code: 'INVALID_TIMESTAMP' },
    });
  });

  it('permits updates in the same millisecond', () => {
    const { campaign } = createFixture();

    expect(
      updateCampaign(campaign, { name: 'New Name' }, campaign.updatedAt),
    ).toMatchObject({
      ok: true,
      value: {
        updatedAt: campaign.updatedAt,
        revision: 2,
      },
    });
  });

  it('increments revisions across consecutive edits', () => {
    const { campaign, later } = createFixture();

    const first = updateCampaign(campaign, { name: 'First Edit' }, later);

    if (!first.ok) {
      throw new Error('First campaign edit failed.');
    }

    expect(
      updateCampaign(first.value, { name: 'Second Edit' }, later),
    ).toMatchObject({
      ok: true,
      value: {
        name: 'Second Edit',
        revision: 3,
      },
    });
  });

  it('rejects revision overflow', () => {
    const { campaign, later } = createFixture();

    expect(
      updateCampaign(
        {
          ...campaign,
          revision: Number.MAX_SAFE_INTEGER,
        },
        { name: 'New Name' },
        later,
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'INVARIANT_VIOLATION' },
    });
  });

  it('rejects an already invalid campaign', () => {
    const { campaign, later } = createFixture();

    expect(
      updateCampaign({ ...campaign, revision: 0 }, { name: 'New Name' }, later)
        .ok,
    ).toBe(false);
  });

  it('does not mutate the original campaign or input', () => {
    const { campaign, later } = createFixture();

    const original = Object.freeze(campaign);
    const input = Object.freeze({
      name: '  New Name  ',
      settingYear: null,
    });

    const snapshot = { ...original };

    updateCampaign(original, input, later);

    expect(original).toEqual(snapshot);
    expect(input.name).toBe('  New Name  ');
    expect(input.settingYear).toBeNull();
  });

  it('does not partially apply an invalid update', () => {
    const { campaign, later } = createFixture();

    const snapshot = { ...campaign };

    const result = updateCampaign(
      campaign,
      {
        name: 'New Name',
        settingYear: -1,
      },
      later,
    );

    expect(result.ok).toBe(false);
    expect(campaign).toEqual(snapshot);
  });

  it('increments revision for an explicitly submitted empty edit', () => {
    const { campaign, later } = createFixture();

    expect(updateCampaign(campaign, {}, later)).toEqual({
      ok: true,
      value: {
        ...campaign,
        updatedAt: later,
        revision: 2,
      },
    });
  });

  it('produces an entity accepted by domain validation', () => {
    const { campaign, later } = createFixture();

    const result = updateCampaign(
      campaign,
      {
        name: 'Updated Campaign',
        settingYear: null,
      },
      later,
    );

    if (!result.ok) {
      throw new Error('Campaign editing failed.');
    }

    expect(validateCampaign(result.value).ok).toBe(true);
  });
});
