import { describe, expect, it } from 'vitest';

import {
  validateExpectedRevision,
  requireCampaignRevision,
  getChangedCampaignFields,
} from '@application/commands/campaign-command-utils';

import { createCampaignFixtures } from '../../fixtures/campaign-fixtures';

describe('Campaign revision validation', () => {
  it.each([1, 2, 100, Number.MAX_SAFE_INTEGER - 1])(
    'accepts revision %s',
    (revision) => {
      expect(validateExpectedRevision(revision).ok).toBe(true);
    },
  );

  it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER])(
    'rejects revision %s',
    (revision) => {
      expect(validateExpectedRevision(revision)).toMatchObject({
        ok: false,
        error: { code: 'VALIDATION_ERROR' },
      });
    },
  );

  it('accepts the current revision', () => {
    const campaign = createCampaignFixtures().create();

    expect(requireCampaignRevision(campaign, 1).ok).toBe(true);
  });

  it('rejects a mismatched revision', () => {
    const campaign = createCampaignFixtures().create();

    expect(requireCampaignRevision(campaign, 2)).toMatchObject({
      ok: false,
      error: {
        code: 'CONFLICT',
        details: {
          expectedRevision: 2,
          actualRevision: 1,
        },
      },
    });
  });

  it('rejects an invalid expected revision', () => {
    const campaign = createCampaignFixtures().create();

    expect(requireCampaignRevision(campaign, 0)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });
});

describe('Campaign changed fields', () => {
  it('reports no changes for identical campaigns', () => {
    const campaign = createCampaignFixtures().create();

    expect(getChangedCampaignFields(campaign, campaign)).toEqual([]);
  });

  it('ignores metadata-only changes', () => {
    const fixtures = createCampaignFixtures();
    const campaign = fixtures.create();
    const updated = fixtures.update(campaign, {});

    expect(getChangedCampaignFields(campaign, updated)).toEqual([]);
  });

  it('detects every editable field', () => {
    const fixtures = createCampaignFixtures();
    const campaign = fixtures.create();

    const updated = fixtures.update(campaign, {
      name: 'New name',
      description: 'New description',
      approach: 'authored',
      setting: 'Night City',
      settingYear: 2045,
      startingLocation: 'Example District',
      notes: 'New notes',
    });

    expect(getChangedCampaignFields(campaign, updated)).toEqual([
      'name',
      'description',
      'approach',
      'setting',
      'settingYear',
      'startingLocation',
      'notes',
    ]);
  });

  it('detects cleared optional fields', () => {
    const fixtures = createCampaignFixtures();

    const campaign = fixtures.create({
      settingYear: 2045,
      startingLocation: 'Example District',
    });

    const updated = fixtures.update(campaign, {
      settingYear: null,
      startingLocation: null,
    });

    expect(getChangedCampaignFields(campaign, updated)).toEqual([
      'settingYear',
      'startingLocation',
    ]);
  });

  it('ignores normalized equivalent names', () => {
    const fixtures = createCampaignFixtures();
    const campaign = fixtures.create();

    const updated = fixtures.update(campaign, {
      name: `  ${campaign.name}  `,
    });

    expect(getChangedCampaignFields(campaign, updated)).toEqual([]);
  });
});
