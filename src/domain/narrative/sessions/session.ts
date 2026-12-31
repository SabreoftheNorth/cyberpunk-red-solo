import {
  createDomainError,
  createEntityMetadata,
  failure,
  parseCampaignId,
  parseEntityId,
  reviseEntityMetadata,
  validateChoice,
} from '@domain/shared';
import type { CampaignId, Result, Timestamp } from '@domain/shared';
import { SESSION_STATUSES } from './session.types';
import type {
  Session,
  SessionId,
  SessionStatus,
  SessionLifecycle,
  CreateSessionInput,
  UpdateSessionInput,
} from './session.types';
import { validateSession, validateSessionDetails } from './session.validation';
import { canTransitionSession } from './session-lifecycle';

export function createSession(
  id: SessionId,
  campaignId: CampaignId,
  input: CreateSessionInput,
  timestamp: Timestamp,
): Result<Session> {
  const owner = parseCampaignId(campaignId);
  if (!owner.ok) return owner;
  const parsed = parseEntityId(id, 'session');
  if (!parsed.ok) return parsed;
  const metadata = createEntityMetadata(parsed.value, timestamp);
  if (!metadata.ok) return metadata;
  const details = validateSessionDetails({
    title: input.title,
    number: input.number,
    summary: input.summary ?? '',
    notes: input.notes ?? '',
    missionIds: input.missionIds ?? [],
    sceneIds: input.sceneIds ?? [],
  });
  if (!details.ok) return details;
  return validateSession({
    ...metadata.value,
    ...details.value,
    campaignId: owner.value,
    status: 'planned',
  });
}

export function updateSession(
  session: Session,
  input: UpdateSessionInput,
  timestamp: Timestamp,
): Result<Session> {
  const current = validateSession(session);
  if (!current.ok) return current;
  const details = validateSessionDetails({
    title: input.title ?? session.title,
    number: input.number ?? session.number,
    summary: input.summary ?? session.summary,
    notes: input.notes ?? session.notes,
    missionIds: input.missionIds ?? session.missionIds,
    sceneIds: input.sceneIds ?? session.sceneIds,
  });
  if (!details.ok) return details;
  const metadata = reviseEntityMetadata(session, timestamp);
  if (!metadata.ok) return metadata;
  return validateSession({ ...session, ...metadata.value, ...details.value });
}

export function transitionSession(
  session: Session,
  target: SessionStatus,
  timestamp: Timestamp,
): Result<Session> {
  const current = validateSession(session);
  if (!current.ok) return current;
  const status = validateChoice(target, SESSION_STATUSES, 'status');
  if (!status.ok) return status;
  if (!canTransitionSession(session.status, target))
    return failure(
      createDomainError('INVALID_STATE', 'Session transition is not allowed.'),
    );
  const metadata = reviseEntityMetadata(
    {
      id: session.id,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      revision: session.revision,
    },
    timestamp,
  );
  if (!metadata.ok) return metadata;
  let lifecycle: SessionLifecycle;
  switch (target) {
    case 'in-progress':
      lifecycle = { status: target, startedAt: session.startedAt ?? timestamp };
      break;
    case 'paused':
    case 'ended':
      if (session.startedAt === undefined)
        return failure(
          createDomainError('INVALID_STATE', 'Session has not started.'),
        );
      lifecycle =
        target === 'paused'
          ? { status: target, startedAt: session.startedAt }
          : {
              status: target,
              startedAt: session.startedAt,
              endedAt: timestamp,
            };
      break;
    case 'cancelled':
      lifecycle = {
        status: target,
        ...(session.startedAt === undefined
          ? {}
          : { startedAt: session.startedAt }),
        endedAt: timestamp,
      };
      break;
    default:
      return failure(
        createDomainError(
          'INVALID_STATE',
          'Session transition is not allowed.',
        ),
      );
  }
  return validateSession({
    ...metadata.value,
    campaignId: session.campaignId,
    title: session.title,
    number: session.number,
    summary: session.summary,
    notes: session.notes,
    missionIds: [...session.missionIds],
    sceneIds: [...session.sceneIds],
    ...lifecycle,
  });
}

export function compareSessions(first: Session, second: Session): number {
  if (first.number !== second.number)
    return first.number < second.number ? -1 : 1;
  if (first.createdAt !== second.createdAt)
    return first.createdAt < second.createdAt ? -1 : 1;
  return first.id < second.id ? -1 : first.id > second.id ? 1 : 0;
}
