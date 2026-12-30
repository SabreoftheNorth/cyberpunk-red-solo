import { CAMPAIGN_STATUSES, CAMPAIGN_APPROACHES } from '@domain/campaign';

import type { Campaign } from '@domain/campaign';

import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { CAMPAIGN_SORT_OPTIONS } from './campaign.queries';

import type {
  CampaignSortOption,
  ListCampaignsParameters,
} from './campaign.queries';

function invalidFilter(field: string): ApplicationResult<never> {
  return applicationFailure(
    createApplicationError(
      'VALIDATION_ERROR',
      'Invalid campaign query parameter.',
      { field },
    ),
  );
}

function isValidFilter<T extends string>(
  value: unknown,
  choices: readonly T[],
): value is readonly T[] {
  return (
    Array.isArray(value) &&
    Array.from(value).every((item) => choices.includes(item))
  );
}

export function validateCampaignQuery(
  parameters: ListCampaignsParameters,
): ApplicationResult<void> {
  if (
    parameters.statuses !== undefined &&
    !isValidFilter(parameters.statuses, CAMPAIGN_STATUSES)
  ) {
    return invalidFilter('statuses');
  }

  if (
    parameters.approaches !== undefined &&
    !isValidFilter(parameters.approaches, CAMPAIGN_APPROACHES)
  ) {
    return invalidFilter('approaches');
  }

  if (
    parameters.search !== undefined &&
    typeof parameters.search !== 'string'
  ) {
    return invalidFilter('search');
  }

  if (
    parameters.sort !== undefined &&
    !CAMPAIGN_SORT_OPTIONS.includes(parameters.sort)
  ) {
    return invalidFilter('sort');
  }

  return applicationSuccess(undefined);
}

function compareText(first: string, second: string): number {
  if (first < second) return -1;
  if (first > second) return 1;
  return 0;
}

function compareCampaigns(
  first: Campaign,
  second: Campaign,
  sort: CampaignSortOption,
): number {
  let comparison: number;

  switch (sort) {
    case 'created-ascending':
      comparison = compareText(first.createdAt, second.createdAt);
      break;

    case 'created-descending':
      comparison = compareText(second.createdAt, first.createdAt);
      break;

    case 'updated-descending':
      comparison = compareText(second.updatedAt, first.updatedAt);
      break;

    case 'name-ascending':
      comparison = compareText(
        first.name.toLowerCase(),
        second.name.toLowerCase(),
      );
      break;
  }

  return comparison || compareText(first.id, second.id);
}

export function filterAndSortCampaigns(
  campaigns: readonly Campaign[],
  parameters: ListCampaignsParameters,
): ApplicationResult<readonly Campaign[]> {
  const validation = validateCampaignQuery(parameters);

  if (!validation.ok) {
    return validation;
  }

  const search = parameters.search?.trim().toLowerCase() ?? '';

  const filtered = campaigns.filter((campaign) => {
    if (
      parameters.statuses !== undefined &&
      !parameters.statuses.includes(campaign.status)
    ) {
      return false;
    }

    if (
      parameters.approaches !== undefined &&
      !parameters.approaches.includes(campaign.approach)
    ) {
      return false;
    }

    if (!search) {
      return true;
    }

    return [
      campaign.name,
      campaign.description,
      campaign.setting,
      campaign.startingLocation ?? '',
    ].some((field) => field.toLowerCase().includes(search));
  });

  filtered.sort((first, second) =>
    compareCampaigns(first, second, parameters.sort ?? 'created-ascending'),
  );

  return applicationSuccess(filtered);
}
