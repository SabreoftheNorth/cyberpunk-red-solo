import {
  createDomainError,
  createEntityMetadata,
  failure,
  parseCampaignId,
  parseEntityId,
  reviseEntityMetadata,
  success,
} from '@domain/shared';
import type { CampaignId, Result, Timestamp } from '@domain/shared';
import { OBJECTIVE_STATUSES } from './objective.types';
import type {
  CreateObjectiveInput,
  Objective,
  ObjectiveId,
  ObjectiveStatus,
  UpdateObjectiveInput,
} from './objective.types';
import {
  validateObjective,
  validateObjectiveDetails,
} from './objective.validation';

export function createObjective(
  id: ObjectiveId,
  campaignId: CampaignId,
  input: CreateObjectiveInput,
  timestamp: Timestamp,
): Result<Objective> {
  const identifier = parseEntityId(id, 'objective');
  if (!identifier.ok) return identifier;

  const owner = parseCampaignId(campaignId);
  if (!owner.ok) return owner;

  const metadata = createEntityMetadata(identifier.value, timestamp);
  if (!metadata.ok) return metadata;

  const details = validateObjectiveDetails({
    missionId: input.missionId,
    title: input.title,
    description: input.description ?? '',
    required: input.required === undefined ? true : input.required,
    position: input.position,
    outcome: input.outcome ?? '',
  });
  if (!details.ok) return details;

  return success({
    ...metadata.value,
    ...details.value,
    campaignId: owner.value,
    status: 'pending',
  });
}

export function updateObjective(
  objective: Objective,
  input: UpdateObjectiveInput,
  timestamp: Timestamp,
): Result<Objective> {
  const current = validateObjective(objective);
  if (!current.ok) return current;

  const details = validateObjectiveDetails({
    missionId: objective.missionId,
    title: input.title ?? objective.title,
    description: input.description ?? objective.description,
    required:
      input.required === undefined ? objective.required : input.required,
    position: input.position ?? objective.position,
    outcome: input.outcome ?? objective.outcome,
  });
  if (!details.ok) return details;

  const metadata = reviseEntityMetadata(
    {
      id: objective.id,
      createdAt: objective.createdAt,
      updatedAt: objective.updatedAt,
      revision: objective.revision,
    },
    timestamp,
  );
  if (!metadata.ok) return metadata;

  return success({
    ...metadata.value,
    ...details.value,
    campaignId: objective.campaignId,
    status: objective.status,
  });
}

export function canTransitionObjective(
  current: ObjectiveStatus,
  target: ObjectiveStatus,
): boolean {
  return (
    OBJECTIVE_STATUSES.includes(current) &&
    OBJECTIVE_STATUSES.includes(target) &&
    current !== target
  );
}

export function transitionObjective(
  objective: Objective,
  status: ObjectiveStatus,
  timestamp: Timestamp,
): Result<Objective> {
  const current = validateObjective(objective);
  if (!current.ok) return current;

  if (!canTransitionObjective(objective.status, status)) {
    return failure(
      createDomainError(
        'INVALID_STATE',
        'Invalid objective status transition.',
      ),
    );
  }

  const metadata = reviseEntityMetadata(objective, timestamp);
  if (!metadata.ok) return metadata;

  return success({
    ...objective,
    ...metadata.value,
    status,
  });
}

export function compareObjectives(left: Objective, right: Objective): number {
  return (
    left.position - right.position ||
    left.createdAt.localeCompare(right.createdAt) ||
    left.id.localeCompare(right.id)
  );
}
