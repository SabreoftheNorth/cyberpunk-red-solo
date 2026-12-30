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

import { MISSION_STATUSES } from './mission.types';

import type {
  Mission,
  MissionId,
  MissionStatus,
  CreateMissionInput,
  UpdateMissionInput,
} from './mission.types';

import { validateMission, validateMissionDetails } from './mission.validation';

export function createMission(
  id: MissionId,
  campaignId: CampaignId,
  input: CreateMissionInput,
  timestamp: Timestamp,
): Result<Mission> {
  const owner = parseCampaignId(campaignId);

  if (!owner.ok) return owner;

  const metadata = createEntityMetadata(id, timestamp);

  if (!metadata.ok) return metadata;

  const details = validateMissionDetails({
    ...(input.chapterId !== undefined ? { chapterId: input.chapterId } : {}),
    category: input.category,
    origin: input.origin,
    outcome: input.outcome ?? '',
    title: input.title,
    description: input.description ?? '',
    position: input.position,
    notes: input.notes ?? '',
  });

  if (!details.ok) return details;

  return validateMission({
    ...metadata.value,
    ...details.value,
    campaignId: owner.value,
    status: 'planned',
  });
}

export function updateMission(
  mission: Mission,
  input: UpdateMissionInput,
  timestamp: Timestamp,
): Result<Mission> {
  const current = validateMission(mission);

  if (!current.ok) return current;

  const chapterId =
    input.chapterId === undefined ? mission.chapterId : input.chapterId;

  const details = validateMissionDetails({
    ...(chapterId !== null && chapterId !== undefined ? { chapterId } : {}),
    category: input.category ?? mission.category,
    origin: input.origin ?? mission.origin,
    outcome: input.outcome ?? mission.outcome,
    title: input.title ?? mission.title,
    description: input.description ?? mission.description,
    position: input.position ?? mission.position,
    notes: input.notes ?? mission.notes,
  });

  if (!details.ok) return details;

  const metadata = reviseEntityMetadata(
    {
      id: mission.id,
      createdAt: mission.createdAt,
      updatedAt: mission.updatedAt,
      revision: mission.revision,
    },
    timestamp,
  );

  if (!metadata.ok) return metadata;

  return success({
    ...metadata.value,
    ...details.value,
    campaignId: mission.campaignId,
    status: mission.status,
  });
}

export function canTransitionMission(
  from: MissionStatus,
  to: MissionStatus,
): boolean {
  return (
    MISSION_STATUSES.includes(from) &&
    MISSION_STATUSES.includes(to) &&
    from !== to
  );
}

export function transitionMission(
  mission: Mission,
  target: MissionStatus,
  timestamp: Timestamp,
): Result<Mission> {
  const current = validateMission(mission);

  if (!current.ok) return current;

  const status = validateChoice(target, MISSION_STATUSES, 'status');

  if (!status.ok) return status;

  if (!canTransitionMission(mission.status, target)) {
    return failure(
      createDomainError(
        'INVALID_STATE',
        'Mission already has the requested status.',
      ),
    );
  }

  const metadata = reviseEntityMetadata(
    {
      id: mission.id,
      createdAt: mission.createdAt,
      updatedAt: mission.updatedAt,
      revision: mission.revision,
    },
    timestamp,
  );

  if (!metadata.ok) return metadata;

  return success({
    ...mission,
    ...metadata.value,
    status: status.value,
  });
}

export function compareMissions(first: Mission, second: Mission): number {
  if (first.position !== second.position) {
    return first.position < second.position ? -1 : 1;
  }

  if (first.createdAt < second.createdAt) return -1;
  if (first.createdAt > second.createdAt) return 1;
  if (first.id < second.id) return -1;
  if (first.id > second.id) return 1;

  return 0;
}
