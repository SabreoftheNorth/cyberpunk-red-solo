import {
  createDomainError,
  createEntityMetadata,
  failure,
  parseCampaignId,
  reviseEntityMetadata,
  success,
  validateChoice,
} from '@domain/shared';

import type { CampaignId, Result, Timestamp } from '@domain/shared';

import { SCENE_STATUSES } from './scene.types';

import type {
  Scene,
  SceneId,
  SceneStatus,
  CreateSceneInput,
  UpdateSceneInput,
} from './scene.types';

import { validateScene, validateSceneDetails } from './scene.validation';

export function createScene(
  id: SceneId,
  campaignId: CampaignId,
  input: CreateSceneInput,
  timestamp: Timestamp,
): Result<Scene> {
  const owner = parseCampaignId(campaignId);

  if (!owner.ok) return owner;

  const metadata = createEntityMetadata(id, timestamp);

  if (!metadata.ok) return metadata;

  const details = validateSceneDetails({
    ...(input.missionId !== undefined ? { missionId: input.missionId } : {}),
    ...(input.location !== undefined ? { location: input.location } : {}),
    outcome: input.outcome ?? '',
    title: input.title,
    description: input.description ?? '',
    position: input.position,
  });

  if (!details.ok) return details;

  return validateScene({
    ...metadata.value,
    ...details.value,
    campaignId: owner.value,
    status: 'planned',
  });
}

export function updateScene(
  scene: Scene,
  input: UpdateSceneInput,
  timestamp: Timestamp,
): Result<Scene> {
  const current = validateScene(scene);

  if (!current.ok) return current;

  const missionId =
    input.missionId === undefined ? scene.missionId : input.missionId;
  const location =
    input.location === undefined ? scene.location : input.location;

  const details = validateSceneDetails({
    ...(missionId !== null && missionId !== undefined ? { missionId } : {}),
    ...(location !== null && location !== undefined ? { location } : {}),
    outcome: input.outcome ?? scene.outcome,
    title: input.title ?? scene.title,
    description: input.description ?? scene.description,
    position: input.position ?? scene.position,
  });

  if (!details.ok) return details;

  const metadata = reviseEntityMetadata(
    {
      id: scene.id,
      createdAt: scene.createdAt,
      updatedAt: scene.updatedAt,
      revision: scene.revision,
    },
    timestamp,
  );

  if (!metadata.ok) return metadata;

  return success({
    ...metadata.value,
    ...details.value,
    campaignId: scene.campaignId,
    status: scene.status,
  });
}

export function canTransitionScene(
  from: SceneStatus,
  to: SceneStatus,
): boolean {
  return (
    SCENE_STATUSES.includes(from) && SCENE_STATUSES.includes(to) && from !== to
  );
}

export function transitionScene(
  scene: Scene,
  target: SceneStatus,
  timestamp: Timestamp,
): Result<Scene> {
  const current = validateScene(scene);

  if (!current.ok) return current;

  const status = validateChoice(target, SCENE_STATUSES, 'status');

  if (!status.ok) return status;

  if (!canTransitionScene(scene.status, target)) {
    return failure(
      createDomainError(
        'INVALID_STATE',
        'Scene already has the requested status.',
      ),
    );
  }

  const metadata = reviseEntityMetadata(
    {
      id: scene.id,
      createdAt: scene.createdAt,
      updatedAt: scene.updatedAt,
      revision: scene.revision,
    },
    timestamp,
  );

  if (!metadata.ok) return metadata;

  return success({
    ...scene,
    ...metadata.value,
    status: status.value,
  });
}

export function compareScenes(first: Scene, second: Scene): number {
  if (first.position !== second.position) {
    return first.position < second.position ? -1 : 1;
  }

  if (first.createdAt < second.createdAt) return -1;
  if (first.createdAt > second.createdAt) return 1;
  if (first.id < second.id) return -1;
  if (first.id > second.id) return 1;

  return 0;
}
