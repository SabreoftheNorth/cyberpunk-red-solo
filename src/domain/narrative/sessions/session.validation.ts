import {
  createDomainError,
  failure,
  success,
  parseEntityId,
  parseCampaignId,
  validateEntityMetadata,
  validateChoice,
  validateText,
  validateNumber,
  isValidTimestamp,
} from '@domain/shared';
import type { Result, EntityId } from '@domain/shared';
import { SESSION_LIMITS, SESSION_STATUSES } from './session.types';
import type { Session, SessionDetails } from './session.types';

function validateIds<K extends string>(
  value: unknown,
  kind: K,
): Result<readonly EntityId<K>[]> {
  if (!Array.isArray(value))
    return failure(
      createDomainError('VALIDATION_ERROR', 'Expected an identifier array.'),
    );
  const ids: EntityId<K>[] = [];
  for (const item of value) {
    const parsed = parseEntityId(item, kind);
    if (!parsed.ok) return parsed;
    if (ids.includes(parsed.value))
      return failure(
        createDomainError(
          'VALIDATION_ERROR',
          'Duplicate association identifier.',
        ),
      );
    ids.push(parsed.value);
  }
  return success(ids);
}

export function validateSessionDetails(
  details: SessionDetails,
): Result<SessionDetails> {
  const title = validateText(details.title, {
    field: 'title',
    minLength: 1,
    maxLength: SESSION_LIMITS.title,
  });
  if (!title.ok) return title;
  const number = validateNumber(details.number, {
    field: 'number',
    min: 1,
    max: SESSION_LIMITS.maxNumber,
    integer: true,
  });
  if (!number.ok) return number;
  const summary = validateText(details.summary, {
    field: 'summary',
    maxLength: SESSION_LIMITS.summary,
    trim: false,
  });
  if (!summary.ok) return summary;
  const notes = validateText(details.notes, {
    field: 'notes',
    maxLength: SESSION_LIMITS.notes,
    trim: false,
  });
  if (!notes.ok) return notes;
  const missionIds = validateIds(details.missionIds, 'mission');
  if (!missionIds.ok) return missionIds;
  const sceneIds = validateIds(details.sceneIds, 'scene');
  if (!sceneIds.ok) return sceneIds;
  return success({
    title: title.value,
    number: number.value,
    summary: summary.value,
    notes: notes.value,
    missionIds: missionIds.value,
    sceneIds: sceneIds.value,
  });
}

export function validateSession(session: Session): Result<Session> {
  const metadata = validateEntityMetadata(session);
  if (!metadata.ok) return metadata;
  const id = parseEntityId(session.id, 'session');
  if (!id.ok) return id;
  const owner = parseCampaignId(session.campaignId);
  if (!owner.ok) return owner;
  const status = validateChoice(session.status, SESSION_STATUSES, 'status');
  if (!status.ok) return status;
  const details = validateSessionDetails(session);
  if (!details.ok) return details;
  if (
    id.value !== session.id ||
    owner.value !== session.campaignId ||
    details.value.title !== session.title ||
    details.value.missionIds.some((id, i) => id !== session.missionIds[i]) ||
    details.value.sceneIds.some((id, i) => id !== session.sceneIds[i])
  )
    return failure(
      createDomainError(
        'VALIDATION_ERROR',
        'Session contains noncanonical values.',
      ),
    );
  const { startedAt, endedAt } = session;
  const requiresStart =
    status.value !== 'planned' && status.value !== 'cancelled';
  const requiresEnd = status.value === 'ended' || status.value === 'cancelled';
  if (
    (requiresStart && startedAt === undefined) ||
    (status.value === 'planned' && startedAt !== undefined) ||
    requiresEnd !== (endedAt !== undefined)
  )
    return failure(
      createDomainError(
        'INVALID_STATE',
        'Invalid session lifecycle timestamps.',
      ),
    );
  if (
    (startedAt !== undefined &&
      (!isValidTimestamp(startedAt) ||
        startedAt < session.createdAt ||
        startedAt > session.updatedAt)) ||
    (endedAt !== undefined &&
      (!isValidTimestamp(endedAt) ||
        endedAt < (startedAt ?? session.createdAt) ||
        endedAt > session.updatedAt))
  )
    return failure(
      createDomainError(
        'INVALID_TIMESTAMP',
        'Invalid session timestamp chronology.',
      ),
    );
  return success(session);
}
