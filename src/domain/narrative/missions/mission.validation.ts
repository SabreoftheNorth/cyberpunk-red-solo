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

import {
  MISSION_LIMITS,
  MISSION_STATUSES,
  MISSION_CATEGORIES,
  MISSION_ORIGINS,
} from './mission.types';

import type { Mission, MissionDetails } from './mission.types';

export function validateMissionDetails(
  details: MissionDetails,
): Result<MissionDetails> {
  const chapterId =
    details.chapterId === undefined
      ? undefined
      : parseEntityId(details.chapterId, 'chapter');

  if (chapterId && !chapterId.ok) return chapterId;

  const category = validateChoice(
    details.category,
    MISSION_CATEGORIES,
    'category',
  );
  if (!category.ok) return category;

  const origin = validateChoice(details.origin, MISSION_ORIGINS, 'origin');
  if (!origin.ok) return origin;

  const outcome = validateText(details.outcome, {
    field: 'outcome',
    maxLength: MISSION_LIMITS.outcome,
    trim: false,
  });
  if (!outcome.ok) return outcome;

  const title = validateText(details.title, {
    field: 'title',
    minLength: 1,
    maxLength: MISSION_LIMITS.title,
  });

  if (!title.ok) return title;

  const description = validateText(details.description, {
    field: 'description',
    maxLength: MISSION_LIMITS.description,
    trim: false,
  });

  if (!description.ok) return description;

  const position = validateNumber(details.position, {
    field: 'position',
    min: MISSION_LIMITS.minPosition,
    max: MISSION_LIMITS.maxPosition,
    integer: true,
  });

  if (!position.ok) return position;

  const notes = validateText(details.notes, {
    field: 'notes',
    maxLength: MISSION_LIMITS.notes,
    trim: false,
  });

  if (!notes.ok) return notes;

  return success({
    ...(chapterId?.ok ? { chapterId: chapterId.value } : {}),
    category: category.value,
    origin: origin.value,
    outcome: outcome.value,
    title: title.value,
    description: description.value,
    position: position.value,
    notes: notes.value,
  });
}

export function validateMission(mission: Mission): Result<Mission> {
  const metadata = validateEntityMetadata(mission);

  if (!metadata.ok) return metadata;

  const id = parseEntityId(mission.id, 'mission');

  if (!id.ok) return id;

  const campaignId = parseCampaignId(mission.campaignId);

  if (!campaignId.ok) return campaignId;

  const status = validateChoice(mission.status, MISSION_STATUSES, 'status');

  if (!status.ok) return status;

  const details = validateMissionDetails(mission);

  if (!details.ok) return details;

  if (
    id.value !== mission.id ||
    campaignId.value !== mission.campaignId ||
    details.value.title !== mission.title ||
    details.value.chapterId !== mission.chapterId
  ) {
    return failure(
      createDomainError(
        'VALIDATION_ERROR',
        'Mission contains noncanonical values.',
      ),
    );
  }

  return success(mission);
}
