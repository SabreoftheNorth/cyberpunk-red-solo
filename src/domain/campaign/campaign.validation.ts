import {
  createDomainError,
  failure,
  success,
  validateChoice,
  validateEntityMetadata,
  validateNumber,
  validateText,
} from '@domain/shared';

import type { Result } from '@domain/shared';

import {
  CAMPAIGN_APPROACHES,
  CAMPAIGN_LIMITS,
  CAMPAIGN_NON_ARCHIVED_STATUSES,
  CAMPAIGN_STATUSES,
} from './campaign.constants';

import type { Campaign, CampaignDetails } from './campaign.types';

export function validateCampaignDetails(
  details: CampaignDetails,
): Result<CampaignDetails> {
  const name = validateText(details.name, {
    field: 'name',
    minLength: 1,
    maxLength: CAMPAIGN_LIMITS.name,
  });

  if (!name.ok) return name;

  const description = validateText(details.description, {
    field: 'description',
    maxLength: CAMPAIGN_LIMITS.description,
    trim: false,
  });

  if (!description.ok) return description;

  const approach = validateChoice(
    details.approach,
    CAMPAIGN_APPROACHES,
    'approach',
  );

  if (!approach.ok) return approach;

  const setting = validateText(details.setting, {
    field: 'setting',
    maxLength: CAMPAIGN_LIMITS.setting,
  });

  if (!setting.ok) return setting;

  const notes = validateText(details.notes, {
    field: 'notes',
    maxLength: CAMPAIGN_LIMITS.notes,
    trim: false,
  });

  if (!notes.ok) return notes;

  let settingYear: number | undefined;

  if (details.settingYear !== undefined) {
    const year = validateNumber(details.settingYear, {
      field: 'settingYear',
      min: CAMPAIGN_LIMITS.minSettingYear,
      max: CAMPAIGN_LIMITS.maxSettingYear,
      integer: true,
    });

    if (!year.ok) return year;

    settingYear = year.value;
  }

  let startingLocation: string | undefined;

  if (details.startingLocation !== undefined) {
    const location = validateText(details.startingLocation, {
      field: 'startingLocation',
      minLength: 1,
      maxLength: CAMPAIGN_LIMITS.startingLocation,
    });

    if (!location.ok) return location;

    startingLocation = location.value;
  }

  return success({
    name: name.value,
    description: description.value,
    approach: approach.value,
    setting: setting.value,
    notes: notes.value,
    ...(settingYear !== undefined ? { settingYear } : {}),
    ...(startingLocation !== undefined ? { startingLocation } : {}),
  });
}

export function validateCampaign(campaign: Campaign): Result<Campaign> {
  const metadata = validateEntityMetadata(campaign);

  if (!metadata.ok) return metadata;

  const details = validateCampaignDetails(campaign);

  if (!details.ok) return details;

  const status = validateChoice(campaign.status, CAMPAIGN_STATUSES, 'status');

  if (!status.ok) return status;

  if (campaign.status === 'archived') {
    const previousStatus = validateChoice(
      campaign.archivedFromStatus,
      CAMPAIGN_NON_ARCHIVED_STATUSES,
      'archivedFromStatus',
    );

    if (!previousStatus.ok) return previousStatus;
  } else if (campaign.archivedFromStatus !== undefined) {
    return failure(
      createDomainError(
        'INVARIANT_VIOLATION',
        'A non-archived campaign cannot retain an archive status.',
      ),
    );
  }

  if (
    campaign.name !== details.value.name ||
    campaign.setting !== details.value.setting ||
    campaign.startingLocation !== details.value.startingLocation
  ) {
    return failure(
      createDomainError(
        'INVARIANT_VIOLATION',
        'Campaign details are not normalized.',
      ),
    );
  }

  return success(campaign);
}
