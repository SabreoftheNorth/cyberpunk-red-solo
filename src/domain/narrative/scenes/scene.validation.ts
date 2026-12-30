import {
  createDomainError,
  failure,
  parseCampaignId,
  parseEntityId,
  success,
  validateChoice,
  validateEntityMetadata,
  validateNumber,
  validateText,
} from '@domain/shared';

import type { Result } from '@domain/shared';

import { SCENE_LIMITS, SCENE_STATUSES } from './scene.types';

import type { Scene, SceneDetails } from './scene.types';

export function validateSceneDetails(
  details: SceneDetails,
): Result<SceneDetails> {
  const missionId =
    details.missionId === undefined
      ? undefined
      : parseEntityId(details.missionId, 'mission');

  if (missionId && !missionId.ok) return missionId;

  const location =
    details.location === undefined
      ? undefined
      : validateText(details.location, {
          field: 'location',
          minLength: 1,
          maxLength: SCENE_LIMITS.location,
        });

  if (location && !location.ok) return location;

  const outcome = validateText(details.outcome, {
    field: 'outcome',
    maxLength: SCENE_LIMITS.outcome,
    trim: false,
  });
  if (!outcome.ok) return outcome;

  const title = validateText(details.title, {
    field: 'title',
    minLength: 1,
    maxLength: SCENE_LIMITS.title,
  });

  if (!title.ok) return title;

  const description = validateText(details.description, {
    field: 'description',
    maxLength: SCENE_LIMITS.description,
    trim: false,
  });

  if (!description.ok) return description;

  const position = validateNumber(details.position, {
    field: 'position',
    min: SCENE_LIMITS.minPosition,
    max: SCENE_LIMITS.maxPosition,
    integer: true,
  });

  if (!position.ok) return position;

  return success({
    ...(missionId?.ok ? { missionId: missionId.value } : {}),
    ...(location?.ok ? { location: location.value } : {}),
    outcome: outcome.value,
    title: title.value,
    description: description.value,
    position: position.value,
  });
}

export function validateScene(scene: Scene): Result<Scene> {
  const metadata = validateEntityMetadata(scene);

  if (!metadata.ok) return metadata;

  const id = parseEntityId(scene.id, 'scene');

  if (!id.ok) return id;

  const campaignId = parseCampaignId(scene.campaignId);

  if (!campaignId.ok) return campaignId;

  const status = validateChoice(scene.status, SCENE_STATUSES, 'status');

  if (!status.ok) return status;

  const details = validateSceneDetails(scene);

  if (!details.ok) return details;

  if (
    id.value !== scene.id ||
    campaignId.value !== scene.campaignId ||
    details.value.title !== scene.title ||
    details.value.missionId !== scene.missionId ||
    details.value.location !== scene.location
  ) {
    return failure(
      createDomainError(
        'VALIDATION_ERROR',
        'Scene contains noncanonical values.',
      ),
    );
  }

  return success(scene);
}
