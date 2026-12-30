import { describe, expect, it } from 'vitest';

import {
  CAMPAIGN_NON_ARCHIVED_STATUSES,
  activateCampaign,
  archiveCampaign,
  canTransitionCampaign,
  completeCampaign,
  createCampaign,
  pauseCampaign,
  restoreCampaign,
  transitionCampaign,
  updateCampaign,
  validateCampaign,
} from '@domain/campaign';

import { parseCampaignId, parseTimestamp } from '@domain/shared';

import type { Campaign, CampaignNonArchivedStatus } from '@domain/campaign';

import type { Timestamp } from '@domain/shared';

function createFixture() {
  const id = parseCampaignId('550e8400-e29b-41d4-a716-446655440000');

  const created = parseTimestamp('2026-01-01T00:00:00.000Z');

  const later = parseTimestamp('2026-01-02T00:00:00.000Z');

  if (!id.ok || !created.ok || !later.ok) {
    throw new Error('Invalid lifecycle fixture.');
  }

  const result = createCampaign(
    id.value,
    {
      name: 'Example Campaign',
      description: 'Example narrative.',
      approach: 'hybrid',
      setting: 'Time of the Red',
      settingYear: 2045,
      startingLocation: 'Example District',
      notes: 'Campaign preparation.',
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

const permittedTransitions = new Set([
  'draft:active',
  'active:paused',
  'active:completed',
  'paused:active',
  'completed:active',
]);

const transitionCases = CAMPAIGN_NON_ARCHIVED_STATUSES.flatMap((from) =>
  CAMPAIGN_NON_ARCHIVED_STATUSES.map((to) => ({
    from,
    to,
    allowed: permittedTransitions.has(`${from}:${to}`),
  })),
);

describe('Campaign lifecycle transitions', () => {
  it.each(transitionCases)(
    '$from -> $to: permitted = $allowed',
    ({ from, to, allowed }) => {
      const { campaign, later } = createFixture();

      const existing: Campaign = {
        ...campaign,
        status: from,
      };

      expect(canTransitionCampaign(from, to)).toBe(allowed);

      const result = transitionCampaign(existing, to, later);

      if (allowed) {
        expect(result).toEqual({
          ok: true,
          value: {
            ...existing,
            status: to,
            updatedAt: later,
            revision: 2,
          },
        });
      } else {
        expect(result).toMatchObject({
          ok: false,
          error: { code: 'INVALID_STATE' },
        });
      }
    },
  );

  it('activates a draft campaign', () => {
    const { campaign, later } = createFixture();

    expect(activateCampaign(campaign, later)).toMatchObject({
      ok: true,
      value: { status: 'active', revision: 2 },
    });
  });

  it('pauses an active campaign', () => {
    const { campaign, later } = createFixture();

    expect(
      pauseCampaign({ ...campaign, status: 'active' }, later),
    ).toMatchObject({
      ok: true,
      value: { status: 'paused', revision: 2 },
    });
  });

  it('resumes a paused campaign', () => {
    const { campaign, later } = createFixture();

    expect(
      activateCampaign({ ...campaign, status: 'paused' }, later),
    ).toMatchObject({
      ok: true,
      value: { status: 'active' },
    });
  });

  it('completes an active campaign', () => {
    const { campaign, later } = createFixture();

    expect(
      completeCampaign({ ...campaign, status: 'active' }, later),
    ).toMatchObject({
      ok: true,
      value: { status: 'completed' },
    });
  });

  it('reopens a completed campaign', () => {
    const { campaign, later } = createFixture();

    expect(
      activateCampaign({ ...campaign, status: 'completed' }, later),
    ).toMatchObject({
      ok: true,
      value: { status: 'active' },
    });
  });

  it.each(CAMPAIGN_NON_ARCHIVED_STATUSES)(
    'rejects ordinary archived-to-%s transitions',
    (target) => {
      const { campaign, later } = createFixture();

      const archived: Campaign = {
        ...campaign,
        status: 'archived',
        archivedFromStatus: 'draft',
      };

      expect(canTransitionCampaign('archived', target)).toBe(false);

      expect(transitionCampaign(archived, target, later)).toMatchObject({
        ok: false,
        error: { code: 'INVALID_STATE' },
      });
    },
  );

  it('rejects unsupported target statuses', () => {
    const { campaign, later } = createFixture();

    expect(
      transitionCampaign(
        campaign,
        'unsupported' as CampaignNonArchivedStatus,
        later,
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('cannot bypass archiving through ordinary transitions', () => {
    const { campaign, later } = createFixture();

    expect(
      transitionCampaign(
        campaign,
        'archived' as CampaignNonArchivedStatus,
        later,
      ).ok,
    ).toBe(false);
  });

  it('rejects invalid existing campaigns', () => {
    const { campaign, later } = createFixture();

    expect(activateCampaign({ ...campaign, revision: 0 }, later).ok).toBe(
      false,
    );
  });

  it('rejects invalid transition timestamps', () => {
    const { campaign } = createFixture();

    expect(activateCampaign(campaign, 'invalid' as Timestamp)).toMatchObject({
      ok: false,
      error: { code: 'INVALID_TIMESTAMP' },
    });
  });

  it('rejects backwards transition timestamps', () => {
    const { campaign, later } = createFixture();

    expect(
      activateCampaign({ ...campaign, updatedAt: later }, campaign.createdAt),
    ).toMatchObject({
      ok: false,
      error: { code: 'INVALID_TIMESTAMP' },
    });
  });

  it('permits transitions within the same millisecond', () => {
    const { campaign } = createFixture();

    expect(activateCampaign(campaign, campaign.updatedAt)).toMatchObject({
      ok: true,
      value: {
        updatedAt: campaign.updatedAt,
        revision: 2,
      },
    });
  });

  it('rejects revision overflow', () => {
    const { campaign, later } = createFixture();

    expect(
      activateCampaign(
        {
          ...campaign,
          revision: Number.MAX_SAFE_INTEGER,
        },
        later,
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'INVARIANT_VIOLATION' },
    });
  });

  it('does not mutate the original campaign', () => {
    const { campaign, later } = createFixture();

    const original = Object.freeze(campaign);
    const snapshot = { ...original };

    activateCampaign(original, later);

    expect(original).toEqual(snapshot);
  });
});

describe('Campaign archiving', () => {
  it.each(CAMPAIGN_NON_ARCHIVED_STATUSES)(
    'archives a %s campaign without losing information',
    (status) => {
      const { campaign, later } = createFixture();

      const existing: Campaign = {
        ...campaign,
        status,
      };

      expect(archiveCampaign(existing, later)).toEqual({
        ok: true,
        value: {
          ...existing,
          status: 'archived',
          archivedFromStatus: status,
          updatedAt: later,
          revision: 2,
        },
      });
    },
  );

  it('rejects repeated archiving', () => {
    const { campaign, later } = createFixture();

    const archived = archiveCampaign(campaign, later);

    if (!archived.ok) {
      throw new Error('Campaign archiving failed.');
    }

    expect(archiveCampaign(archived.value, later)).toMatchObject({
      ok: false,
      error: { code: 'INVALID_STATE' },
    });
  });

  it('rejects invalid archive timestamps', () => {
    const { campaign } = createFixture();

    expect(archiveCampaign(campaign, 'invalid' as Timestamp)).toMatchObject({
      ok: false,
      error: { code: 'INVALID_TIMESTAMP' },
    });
  });

  it('rejects backwards archive timestamps', () => {
    const { campaign, later } = createFixture();

    expect(
      archiveCampaign({ ...campaign, updatedAt: later }, campaign.createdAt).ok,
    ).toBe(false);
  });

  it('rejects invalid campaigns before archiving', () => {
    const { campaign, later } = createFixture();

    expect(archiveCampaign({ ...campaign, revision: 0 }, later).ok).toBe(false);
  });

  it('rejects revision overflow during archiving', () => {
    const { campaign, later } = createFixture();

    expect(
      archiveCampaign(
        {
          ...campaign,
          revision: Number.MAX_SAFE_INTEGER,
        },
        later,
      ).ok,
    ).toBe(false);
  });

  it('does not mutate the original campaign', () => {
    const { campaign, later } = createFixture();

    const original = Object.freeze(campaign);
    const snapshot = { ...original };

    archiveCampaign(original, later);

    expect(original).toEqual(snapshot);
  });

  it('produces a valid archived campaign', () => {
    const { campaign, later } = createFixture();

    const archived = archiveCampaign(campaign, later);

    if (!archived.ok) {
      throw new Error('Campaign archiving failed.');
    }

    expect(validateCampaign(archived.value).ok).toBe(true);
  });
});

describe('Campaign restoration', () => {
  it.each(CAMPAIGN_NON_ARCHIVED_STATUSES)(
    'restores the original %s status',
    (status) => {
      const { campaign, later } = createFixture();

      const existing: Campaign = {
        ...campaign,
        status,
      };

      const archived = archiveCampaign(existing, later);

      if (!archived.ok) {
        throw new Error('Campaign archiving failed.');
      }

      expect(restoreCampaign(archived.value, later)).toEqual({
        ok: true,
        value: {
          ...existing,
          updatedAt: later,
          revision: 3,
        },
      });
    },
  );

  it.each(CAMPAIGN_NON_ARCHIVED_STATUSES)(
    'rejects restoring a non-archived %s campaign',
    (status) => {
      const { campaign, later } = createFixture();

      expect(restoreCampaign({ ...campaign, status }, later)).toMatchObject({
        ok: false,
        error: { code: 'INVALID_STATE' },
      });
    },
  );

  it('removes archive metadata entirely', () => {
    const { campaign, later } = createFixture();

    const archived = archiveCampaign(campaign, later);

    if (!archived.ok) {
      throw new Error('Campaign archiving failed.');
    }

    const restored = restoreCampaign(archived.value, later);

    if (!restored.ok) {
      throw new Error('Campaign restoration failed.');
    }

    expect(restored.value).not.toHaveProperty('archivedFromStatus');

    expect(validateCampaign(restored.value).ok).toBe(true);
  });

  it('rejects invalid restoration timestamps', () => {
    const { campaign, later } = createFixture();

    const archived = archiveCampaign(campaign, later);

    if (!archived.ok) {
      throw new Error('Campaign archiving failed.');
    }

    expect(
      restoreCampaign(archived.value, 'invalid' as Timestamp),
    ).toMatchObject({
      ok: false,
      error: { code: 'INVALID_TIMESTAMP' },
    });
  });

  it('rejects backwards restoration timestamps', () => {
    const { campaign, later } = createFixture();

    const archived = archiveCampaign(campaign, later);

    if (!archived.ok) {
      throw new Error('Campaign archiving failed.');
    }

    expect(restoreCampaign(archived.value, campaign.createdAt).ok).toBe(false);
  });

  it('rejects revision overflow during restoration', () => {
    const { campaign, later } = createFixture();

    const archived: Campaign = {
      ...campaign,
      status: 'archived',
      archivedFromStatus: 'draft',
      revision: Number.MAX_SAFE_INTEGER,
    };

    expect(restoreCampaign(archived, later).ok).toBe(false);
  });

  it('rejects corrupted archive metadata', () => {
    const { campaign, later } = createFixture();

    const corrupted = {
      ...campaign,
      status: 'archived',
      archivedFromStatus: 'archived',
    } as unknown as Campaign;

    expect(restoreCampaign(corrupted, later).ok).toBe(false);
  });

  it('does not mutate the archived campaign', () => {
    const { campaign, later } = createFixture();

    const archived = archiveCampaign(campaign, later);

    if (!archived.ok) {
      throw new Error('Campaign archiving failed.');
    }

    const original = Object.freeze(archived.value);
    const snapshot = { ...original };

    restoreCampaign(original, later);

    expect(original).toEqual(snapshot);
  });

  it('allows editing after restoration', () => {
    const { campaign, later } = createFixture();

    const archived = archiveCampaign(campaign, later);

    if (!archived.ok) {
      throw new Error('Campaign archiving failed.');
    }

    const restored = restoreCampaign(archived.value, later);

    if (!restored.ok) {
      throw new Error('Campaign restoration failed.');
    }

    expect(
      updateCampaign(restored.value, { name: 'Restored Campaign' }, later),
    ).toMatchObject({
      ok: true,
      value: {
        name: 'Restored Campaign',
        status: 'draft',
        revision: 4,
      },
    });
  });
});

describe('Complete campaign lifecycle', () => {
  it('supports an entire campaign lifecycle without data loss', () => {
    const { campaign, later } = createFixture();

    const operations = [
      activateCampaign,
      pauseCampaign,
      activateCampaign,
      completeCampaign,
      activateCampaign,
      completeCampaign,
      archiveCampaign,
      restoreCampaign,
    ];

    let current: Campaign = campaign;

    for (const operation of operations) {
      const result = operation(current, later);

      if (!result.ok) {
        throw new Error(result.error.message);
      }

      current = result.value;

      expect(validateCampaign(current).ok).toBe(true);
    }

    expect(current).toEqual({
      ...campaign,
      status: 'completed',
      updatedAt: later,
      revision: 9,
    });
  });
});
