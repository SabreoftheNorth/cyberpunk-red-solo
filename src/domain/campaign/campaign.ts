import {
  createDomainError,
  createEntityMetadata,
  failure,
  reviseEntityMetadata,
} from '@domain/shared';

import type { CampaignId, Result, Timestamp } from '@domain/shared';

import type {
  Campaign,
  CampaignDetails,
  CreateCampaignInput,
  UpdateCampaignInput,
} from './campaign.types';

import {
  validateCampaign,
  validateCampaignDetails,
} from './campaign.validation';

export function createCampaign(
  id: CampaignId,
  input: CreateCampaignInput,
  timestamp: Timestamp,
): Result<Campaign> {
  const metadata = createEntityMetadata(id, timestamp);

  if (!metadata.ok) return metadata;

  const details = validateCampaignDetails({
    name: input.name,
    description: input.description === undefined ? '' : input.description,
    approach: input.approach,
    setting: input.setting === undefined ? '' : input.setting,
    notes: input.notes === undefined ? '' : input.notes,
    ...(input.settingYear !== undefined
      ? { settingYear: input.settingYear }
      : {}),
    ...(input.startingLocation !== undefined
      ? { startingLocation: input.startingLocation }
      : {}),
  });

  if (!details.ok) return details;

  return validateCampaign({
    ...metadata.value,
    ...details.value,
    status: 'draft',
  });
}

export function updateCampaign(
  campaign: Campaign,
  input: UpdateCampaignInput,
  timestamp: Timestamp,
): Result<Campaign> {
  const existing = validateCampaign(campaign);

  if (!existing.ok) return existing;

  if (campaign.status === 'archived') {
    return failure(
      createDomainError(
        'INVALID_STATE',
        'Archived campaigns must be restored before editing.',
      ),
    );
  }

  const settingYear =
    input.settingYear === undefined ? campaign.settingYear : input.settingYear;

  const startingLocation =
    input.startingLocation === undefined
      ? campaign.startingLocation
      : input.startingLocation;

  const candidate: CampaignDetails = {
    name: input.name === undefined ? campaign.name : input.name,
    description:
      input.description === undefined
        ? campaign.description
        : input.description,
    approach: input.approach === undefined ? campaign.approach : input.approach,
    setting: input.setting === undefined ? campaign.setting : input.setting,
    notes: input.notes === undefined ? campaign.notes : input.notes,
    ...(settingYear !== undefined && settingYear !== null
      ? { settingYear }
      : {}),
    ...(startingLocation !== undefined && startingLocation !== null
      ? { startingLocation }
      : {}),
  };

  const details = validateCampaignDetails(candidate);

  if (!details.ok) return details;

  const metadata = reviseEntityMetadata(
    {
      id: campaign.id,
      createdAt: campaign.createdAt,
      updatedAt: campaign.updatedAt,
      revision: campaign.revision,
    },
    timestamp,
  );

  if (!metadata.ok) return metadata;

  return validateCampaign({
    ...metadata.value,
    ...details.value,
    status: campaign.status,
  });
}
