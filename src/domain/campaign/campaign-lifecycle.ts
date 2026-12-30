import {
  createDomainError,
  failure,
  reviseEntityMetadata,
  validateChoice,
} from '@domain/shared';

import type { Result, Timestamp } from '@domain/shared';

import { CAMPAIGN_NON_ARCHIVED_STATUSES } from './campaign.constants';

import type {
  Campaign,
  CampaignStatus,
  CampaignNonArchivedStatus,
} from './campaign.types';

import { validateCampaign } from './campaign.validation';

const ALLOWED_TRANSITIONS: Readonly<
  Record<CampaignNonArchivedStatus, readonly CampaignNonArchivedStatus[]>
> = {
  draft: ['active'],
  active: ['paused', 'completed'],
  paused: ['active'],
  completed: ['active'],
};

export function canTransitionCampaign(
  from: CampaignStatus,
  to: CampaignNonArchivedStatus,
): boolean {
  if (from === 'archived') return false;

  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function transitionCampaign(
  campaign: Campaign,
  target: CampaignNonArchivedStatus,
  timestamp: Timestamp,
): Result<Campaign> {
  const existing = validateCampaign(campaign);

  if (!existing.ok) return existing;

  const targetValidation = validateChoice(
    target,
    CAMPAIGN_NON_ARCHIVED_STATUSES,
    'targetStatus',
  );

  if (!targetValidation.ok) return targetValidation;

  if (
    campaign.status === 'archived' ||
    !canTransitionCampaign(campaign.status, target)
  ) {
    return failure(
      createDomainError(
        'INVALID_STATE',
        'Campaign lifecycle transition is not permitted.',
        {
          from: campaign.status,
          to: target,
        },
      ),
    );
  }

  const revised = reviseEntityMetadata(campaign, timestamp);

  if (!revised.ok) return revised;

  return validateCampaign({
    ...campaign,
    ...revised.value,
    status: target,
  });
}

export function activateCampaign(
  campaign: Campaign,
  timestamp: Timestamp,
): Result<Campaign> {
  return transitionCampaign(campaign, 'active', timestamp);
}

export function pauseCampaign(
  campaign: Campaign,
  timestamp: Timestamp,
): Result<Campaign> {
  return transitionCampaign(campaign, 'paused', timestamp);
}

export function completeCampaign(
  campaign: Campaign,
  timestamp: Timestamp,
): Result<Campaign> {
  return transitionCampaign(campaign, 'completed', timestamp);
}

export function archiveCampaign(
  campaign: Campaign,
  timestamp: Timestamp,
): Result<Campaign> {
  const existing = validateCampaign(campaign);

  if (!existing.ok) return existing;

  if (campaign.status === 'archived') {
    return failure(
      createDomainError('INVALID_STATE', 'Campaign is already archived.'),
    );
  }

  const revised = reviseEntityMetadata(campaign, timestamp);

  if (!revised.ok) return revised;

  return validateCampaign({
    ...campaign,
    ...revised.value,
    status: 'archived',
    archivedFromStatus: campaign.status,
  });
}

export function restoreCampaign(
  campaign: Campaign,
  timestamp: Timestamp,
): Result<Campaign> {
  const existing = validateCampaign(campaign);

  if (!existing.ok) return existing;

  if (campaign.status !== 'archived') {
    return failure(
      createDomainError(
        'INVALID_STATE',
        'Only archived campaigns can be restored.',
      ),
    );
  }

  const revised = reviseEntityMetadata(
    {
      id: campaign.id,
      createdAt: campaign.createdAt,
      updatedAt: campaign.updatedAt,
      revision: campaign.revision,
    },
    timestamp,
  );

  if (!revised.ok) return revised;

  const { archivedFromStatus, ...remaining } = campaign;

  return validateCampaign({
    ...remaining,
    ...revised.value,
    status: archivedFromStatus,
  });
}
