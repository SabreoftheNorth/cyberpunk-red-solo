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
import { OBJECTIVE_LIMITS, OBJECTIVE_STATUSES } from './objective.types';
import type { Objective, ObjectiveDetails } from './objective.types';

export function validateObjectiveDetails(
  details: ObjectiveDetails,
): Result<ObjectiveDetails> {
  const missionId = parseEntityId(details.missionId, 'mission');
  if (!missionId.ok) return missionId;

  const title = validateText(details.title, {
    field: 'title',
    minLength: 1,
    maxLength: OBJECTIVE_LIMITS.title,
  });
  if (!title.ok) return title;

  const description = validateText(details.description, {
    field: 'description',
    maxLength: OBJECTIVE_LIMITS.description,
    trim: false,
  });
  if (!description.ok) return description;

  const outcome = validateText(details.outcome, {
    field: 'outcome',
    maxLength: OBJECTIVE_LIMITS.outcome,
    trim: false,
  });
  if (!outcome.ok) return outcome;

  const position = validateNumber(details.position, {
    field: 'position',
    min: OBJECTIVE_LIMITS.minPosition,
    max: OBJECTIVE_LIMITS.maxPosition,
    integer: true,
  });
  if (!position.ok) return position;

  if (typeof details.required !== 'boolean') {
    return failure(
      createDomainError('VALIDATION_ERROR', 'Required must be a boolean.'),
    );
  }

  return success({
    missionId: missionId.value,
    title: title.value,
    description: description.value,
    required: details.required,
    position: position.value,
    outcome: outcome.value,
  });
}

export function validateObjective(objective: Objective): Result<Objective> {
  const metadata = validateEntityMetadata(objective);
  if (!metadata.ok) return metadata;

  const id = parseEntityId(objective.id, 'objective');
  if (!id.ok) return id;

  const campaignId = parseCampaignId(objective.campaignId);
  if (!campaignId.ok) return campaignId;

  const status = validateChoice(objective.status, OBJECTIVE_STATUSES, 'status');
  if (!status.ok) return status;

  const details = validateObjectiveDetails(objective);
  if (!details.ok) return details;

  if (
    id.value !== objective.id ||
    campaignId.value !== objective.campaignId ||
    details.value.missionId !== objective.missionId ||
    details.value.title !== objective.title
  ) {
    return failure(
      createDomainError(
        'VALIDATION_ERROR',
        'Objective contains noncanonical values.',
      ),
    );
  }

  return success(objective);
}
