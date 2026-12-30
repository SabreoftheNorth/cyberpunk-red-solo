import type { Campaign, CampaignDetails } from '@domain/campaign';

import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

const EDITABLE_FIELDS = [
  'name',
  'description',
  'approach',
  'setting',
  'settingYear',
  'startingLocation',
  'notes',
] as const satisfies readonly (keyof CampaignDetails)[];

export function validateExpectedRevision(
  revision: number,
): ApplicationResult<void> {
  if (
    !Number.isSafeInteger(revision) ||
    revision < 1 ||
    revision >= Number.MAX_SAFE_INTEGER
  ) {
    return applicationFailure(
      createApplicationError(
        'VALIDATION_ERROR',
        'Expected campaign revision is invalid.',
      ),
    );
  }

  return applicationSuccess(undefined);
}

export function requireCampaignRevision(
  campaign: Campaign,
  expectedRevision: number,
): ApplicationResult<void> {
  const validation = validateExpectedRevision(expectedRevision);

  if (!validation.ok) {
    return validation;
  }

  if (campaign.revision !== expectedRevision) {
    return applicationFailure(
      createApplicationError('CONFLICT', 'Campaign revision conflict.', {
        campaignId: campaign.id,
        expectedRevision,
        actualRevision: campaign.revision,
      }),
    );
  }

  return applicationSuccess(undefined);
}

export function getChangedCampaignFields(
  previous: Campaign,
  current: Campaign,
): readonly (keyof CampaignDetails)[] {
  return EDITABLE_FIELDS.filter((field) => previous[field] !== current[field]);
}
