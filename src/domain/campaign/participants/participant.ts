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

import { PARTICIPANT_STATUSES } from './participant.types';

import type {
  CampaignParticipant,
  CreateParticipantInput,
  ParticipantId,
  ParticipantStatus,
  UpdateParticipantInput,
} from './participant.types';

import {
  validateParticipant,
  validateParticipantDetails,
} from './participant.validation';

export function createParticipant(
  id: ParticipantId,
  campaignId: CampaignId,
  input: CreateParticipantInput,
  timestamp: Timestamp,
): Result<CampaignParticipant> {
  const owner = parseCampaignId(campaignId);

  if (!owner.ok) return owner;

  const metadata = createEntityMetadata(id, timestamp);

  if (!metadata.ok) return metadata;

  const details = validateParticipantDetails({
    name: input.name,
    participationType: input.participationType,
    notes: input.notes ?? '',
    ...(input.alias !== undefined ? { alias: input.alias } : {}),
    ...(input.role !== undefined ? { role: input.role } : {}),
  });

  if (!details.ok) return details;

  return validateParticipant({
    ...metadata.value,
    ...details.value,
    campaignId: owner.value,
    status: 'active',
  });
}

export function updateParticipant(
  participant: CampaignParticipant,
  input: UpdateParticipantInput,
  timestamp: Timestamp,
): Result<CampaignParticipant> {
  const current = validateParticipant(participant);

  if (!current.ok) return current;

  const alias =
    input.alias === undefined ? participant.alias : (input.alias ?? undefined);

  const role =
    input.role === undefined ? participant.role : (input.role ?? undefined);

  const details = validateParticipantDetails({
    name: input.name ?? participant.name,
    participationType: input.participationType ?? participant.participationType,
    notes: input.notes ?? participant.notes,
    ...(alias !== undefined ? { alias } : {}),
    ...(role !== undefined ? { role } : {}),
  });

  if (!details.ok) return details;

  const metadata = reviseEntityMetadata(
    {
      id: participant.id,
      createdAt: participant.createdAt,
      updatedAt: participant.updatedAt,
      revision: participant.revision,
    },
    timestamp,
  );

  if (!metadata.ok) return metadata;

  return success({
    ...metadata.value,
    ...details.value,
    campaignId: participant.campaignId,
    status: participant.status,
  });
}

export function canTransitionParticipant(
  from: ParticipantStatus,
  to: ParticipantStatus,
): boolean {
  return (
    PARTICIPANT_STATUSES.includes(from) &&
    PARTICIPANT_STATUSES.includes(to) &&
    from !== to
  );
}

export function transitionParticipant(
  participant: CampaignParticipant,
  target: ParticipantStatus,
  timestamp: Timestamp,
): Result<CampaignParticipant> {
  const current = validateParticipant(participant);

  if (!current.ok) return current;

  const status = validateChoice(target, PARTICIPANT_STATUSES, 'status');

  if (!status.ok) return status;

  if (!canTransitionParticipant(participant.status, target)) {
    return failure(
      createDomainError(
        'INVALID_STATE',
        'Participant already has the requested status.',
      ),
    );
  }

  const metadata = reviseEntityMetadata(
    {
      id: participant.id,
      createdAt: participant.createdAt,
      updatedAt: participant.updatedAt,
      revision: participant.revision,
    },
    timestamp,
  );

  if (!metadata.ok) return metadata;

  return success({
    ...participant,
    ...metadata.value,
    status: status.value,
  });
}
