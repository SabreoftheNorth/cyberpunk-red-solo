import { describe, expect, it } from 'vitest';

import {
  validateCampaignQuery,
  filterAndSortCampaigns,
} from '@application/queries/campaign-query-utils';

import type { ListCampaignsParameters } from '@application/queries/campaign.queries';

import { activateCampaign, archiveCampaign } from '@domain/campaign';

import type { Campaign } from '@domain/campaign';

import { createCampaignFixtures } from '../../fixtures/campaign-fixtures';

function setup() {
  const fixtures = createCampaignFixtures();

  const first = fixtures.create({
    name: 'Zulu',
    approach: 'authored',
    description: 'Corporate espionage',
  });

  fixtures.clock.set('2026-01-02T00:00:00.000Z');

  const second = fixtures.create({
    name: 'Alpha',
    approach: 'hybrid',
    setting: 'Night City',
  });

  fixtures.clock.set('2026-01-03T00:00:00.000Z');

  const third = fixtures.create({
    name: 'Bravo',
    approach: 'emergent',
    startingLocation: 'Example District',
  });

  const active = activateCampaign(second, fixtures.clock.now());

  const archived = archiveCampaign(third, fixtures.clock.now());

  if (!active.ok || !archived.ok) {
    throw new Error('Failed to prepare query fixtures.');
  }

  return {
    first,
    second: active.value,
    third: archived.value,
    campaigns: [archived.value, first, active.value],
  };
}

function query(
  campaigns: readonly Campaign[],
  parameters: ListCampaignsParameters = {},
) {
  const result = filterAndSortCampaigns(campaigns, parameters);

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return result.value;
}

describe('Campaign query validation', () => {
  it('accepts empty parameters', () => {
    expect(validateCampaignQuery({}).ok).toBe(true);
  });

  it.each([
    { statuses: ['invalid'] },
    { statuses: 'draft' },
    { approaches: ['invalid'] },
    { approaches: 'hybrid' },
    { search: 123 },
    { sort: 'invalid' },
  ])('rejects invalid parameters %j', (parameters) => {
    expect(
      validateCampaignQuery(parameters as unknown as ListCampaignsParameters),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('rejects sparse filter arrays', () => {
    const statuses = new Array(1);

    expect(validateCampaignQuery({ statuses })).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });
});

describe('Campaign filtering', () => {
  it('includes archived campaigns by default', () => {
    const { campaigns, first, second, third } = setup();

    expect(query(campaigns)).toEqual([first, second, third]);
  });

  it('filters by status', () => {
    const { campaigns, second } = setup();

    expect(
      query(campaigns, {
        statuses: ['active'],
      }),
    ).toEqual([second]);
  });

  it('matches multiple statuses', () => {
    const { campaigns, first, third } = setup();

    expect(
      query(campaigns, {
        statuses: ['draft', 'archived'],
      }),
    ).toEqual([first, third]);
  });

  it('filters by approach', () => {
    const { campaigns, first } = setup();

    expect(
      query(campaigns, {
        approaches: ['authored'],
      }),
    ).toEqual([first]);
  });

  it('combines filter categories', () => {
    const { campaigns, second } = setup();

    expect(
      query(campaigns, {
        statuses: ['draft', 'active'],
        approaches: ['hybrid'],
      }),
    ).toEqual([second]);
  });

  it('returns no results for an empty status filter', () => {
    expect(
      query(setup().campaigns, {
        statuses: [],
      }),
    ).toEqual([]);
  });

  it('returns no results for an empty approach filter', () => {
    expect(
      query(setup().campaigns, {
        approaches: [],
      }),
    ).toEqual([]);
  });

  it.each([
    ['  ZULU  ', 'Zulu'],
    ['ESPIONAGE', 'Zulu'],
    ['night city', 'Alpha'],
    ['district', 'Bravo'],
  ])('searches for %s', (search, name) => {
    expect(query(setup().campaigns, { search })).toEqual([
      expect.objectContaining({ name }),
    ]);
  });

  it('ignores whitespace-only searches', () => {
    expect(
      query(setup().campaigns, {
        search: '   ',
      }),
    ).toHaveLength(3);
  });

  it('returns no results for an unmatched search', () => {
    expect(
      query(setup().campaigns, {
        search: 'unmatched',
      }),
    ).toEqual([]);
  });

  it('combines search and status filters', () => {
    expect(
      query(setup().campaigns, {
        search: 'Zulu',
        statuses: ['active'],
      }),
    ).toEqual([]);
  });

  it('handles an empty campaign collection', () => {
    expect(query([])).toEqual([]);
  });
});

describe('Campaign sorting', () => {
  it('sorts by ascending creation time', () => {
    const { campaigns, first, second, third } = setup();

    expect(
      query(campaigns, {
        sort: 'created-ascending',
      }),
    ).toEqual([first, second, third]);
  });

  it('sorts by descending creation time', () => {
    const { campaigns, first, second, third } = setup();

    expect(
      query(campaigns, {
        sort: 'created-descending',
      }),
    ).toEqual([third, second, first]);
  });

  it('sorts by descending update time', () => {
    const { campaigns, first, second, third } = setup();

    expect(
      query(campaigns, {
        sort: 'updated-descending',
      }),
    ).toEqual([second, third, first]);
  });

  it('sorts alphabetically by name', () => {
    const { campaigns, first, second, third } = setup();

    expect(
      query(campaigns, {
        sort: 'name-ascending',
      }),
    ).toEqual([second, third, first]);
  });

  it('sorts names without case sensitivity', () => {
    const fixtures = createCampaignFixtures();

    const first = fixtures.create({ name: 'alpha' });
    const second = fixtures.create({ name: 'Bravo' });

    expect(
      query([second, first], {
        sort: 'name-ascending',
      }),
    ).toEqual([first, second]);
  });

  it('breaks name ties by identifier', () => {
    const fixtures = createCampaignFixtures();

    const first = fixtures.create({ name: 'Example' });
    const second = fixtures.create({ name: 'example' });

    expect(
      query([second, first], {
        sort: 'name-ascending',
      }),
    ).toEqual([first, second]);
  });

  it('does not mutate the original collection', () => {
    const { campaigns } = setup();
    const original = [...campaigns];

    query(campaigns, { sort: 'name-ascending' });

    expect(campaigns).toEqual(original);
  });
});
