import {
  createDomainError,
  failure,
  parseCampaignId,
  parseEntityId,
  success,
  validateChoice,
  validateEntityMetadata,
  validateText,
} from '@domain/shared';

import type { Result } from '@domain/shared';

import {
  PARTICIPANT_LIMITS,
  PARTICIPANT_STATUSES,
  PARTICIPATION_TYPES,
} from './participant.types';

import type {
  CampaignParticipant,
  ParticipantDetails,
} from './participant.types';

export function validateParticipantDetails(
  details: ParticipantDetails,
): Result<ParticipantDetails> {
  const name = validateText(details.name, {
    field: 'name',
    minLength: 1,
    maxLength: PARTICIPANT_LIMITS.name,
  });

  if (!name.ok) return name;

  const type = validateChoice(
    details.participationType,
    PARTICIPATION_TYPES,
    'participationType',
  );

  if (!type.ok) return type;

  const notes = validateText(details.notes, {
    field: 'notes',
    maxLength: PARTICIPANT_LIMITS.notes,
    trim: false,
  });

  if (!notes.ok) return notes;

  let alias: string | undefined;
  let role: string | undefined;

  if (details.alias !== undefined) {
    const result = validateText(details.alias, {
      field: 'alias',
      minLength: 1,
      maxLength: PARTICIPANT_LIMITS.alias,
    });

    if (!result.ok) return result;

    alias = result.value;
  }

  if (details.role !== undefined) {
    const result = validateText(details.role, {
      field: 'role',
      minLength: 1,
      maxLength: PARTICIPANT_LIMITS.role,
    });

    if (!result.ok) return result;

    role = result.value;
  }

  return success({
    name: name.value,
    participationType: type.value,
    notes: notes.value,
    ...(alias !== undefined ? { alias } : {}),
    ...(role !== undefined ? { role } : {}),
  });
}

export function validateParticipant(
  participant: CampaignParticipant,
): Result<CampaignParticipant> {
  const metadata = validateEntityMetadata(participant);

  if (!metadata.ok) return metadata;

  const id = parseEntityId(participant.id, 'participant');

  if (!id.ok) return id;

  const campaignId = parseCampaignId(participant.campaignId);

  if (!campaignId.ok) return campaignId;

  const status = validateChoice(
    participant.status,
    PARTICIPANT_STATUSES,
    'status',
  );

  if (!status.ok) return status;

  const details = validateParticipantDetails(participant);

  if (!details.ok) return details;

  if (
    id.value !== participant.id ||
    campaignId.value !== participant.campaignId ||
    details.value.name !== participant.name ||
    details.value.alias !== participant.alias ||
    details.value.role !== participant.role
  ) {
    return failure(
      createDomainError(
        'VALIDATION_ERROR',
        'Participant contains noncanonical values.',
      ),
    );
  }

  return success(participant);
}
