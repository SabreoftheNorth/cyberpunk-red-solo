import { createDomainError } from './domain-error';

import { entityIdsEqual, isValidEntityId } from './entity-id';

import { failure, success } from './result';

import type { CampaignId } from './entity-id';

import type { Result } from './result';

export interface CampaignOwned {
  readonly campaignId: CampaignId;
}

export function belongsToCampaign(
  entity: CampaignOwned,
  campaignId: CampaignId,
): boolean {
  return (
    isValidEntityId(entity.campaignId) &&
    isValidEntityId(campaignId) &&
    entityIdsEqual(entity.campaignId, campaignId)
  );
}

export function requireCampaignOwnership<T extends CampaignOwned>(
  entity: T,
  campaignId: CampaignId,
): Result<T> {
  if (!belongsToCampaign(entity, campaignId)) {
    return failure(
      createDomainError(
        'CAMPAIGN_MISMATCH',
        'Entity does not belong to the requested campaign.',
        {
          expectedCampaignId: campaignId,
          actualCampaignId: entity.campaignId,
        },
      ),
    );
  }

  return success(entity);
}

export function requireSameCampaign(
  first: CampaignOwned,
  second: CampaignOwned,
): Result<CampaignId> {
  if (!belongsToCampaign(first, second.campaignId)) {
    return failure(
      createDomainError(
        'CAMPAIGN_MISMATCH',
        'Entities belong to different campaigns.',
        {
          firstCampaignId: first.campaignId,
          secondCampaignId: second.campaignId,
        },
      ),
    );
  }

  return success(first.campaignId);
}

export function requireAllCampaignOwnership<T extends CampaignOwned>(
  entities: readonly T[],
  campaignId: CampaignId,
): Result<readonly T[]> {
  if (!isValidEntityId(campaignId)) {
    return failure(
      createDomainError(
        'INVALID_IDENTIFIER',
        'Campaign identifier is invalid.',
      ),
    );
  }

  for (const entity of entities) {
    const ownership = requireCampaignOwnership(entity, campaignId);

    if (!ownership.ok) {
      return ownership;
    }
  }

  return success(entities);
}
