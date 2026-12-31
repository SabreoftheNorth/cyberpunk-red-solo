import type { CampaignEvent } from './campaign-event';

import type { SessionId, SessionStatus } from '@domain/narrative/sessions';

import type { MissionId } from '@domain/narrative/missions';
import type { SceneId } from '@domain/narrative/scenes';

export const SESSION_EVENT_TYPES = [
  'session.created',
  'session.updated',
  'session.status-changed',
] as const;

export type SessionEventType = (typeof SESSION_EVENT_TYPES)[number];

export type SessionCreatedPayload = {
  readonly sessionId: SessionId;
  readonly title: string;
  readonly number: number;
  readonly missionIds: readonly MissionId[];
  readonly sceneIds: readonly SceneId[];
  readonly status: SessionStatus;
  readonly revision: number;
};

export type SessionUpdatedPayload = {
  readonly sessionId: SessionId;
  readonly previousRevision: number;
  readonly revision: number;
  readonly changedFields: readonly string[];
};

export type SessionStatusChangedPayload = {
  readonly sessionId: SessionId;
  readonly previousStatus: SessionStatus;
  readonly status: SessionStatus;
  readonly previousRevision: number;
  readonly revision: number;
};

export type SessionApplicationEvent =
  | CampaignEvent<'session.created', SessionCreatedPayload>
  | CampaignEvent<'session.updated', SessionUpdatedPayload>
  | CampaignEvent<'session.status-changed', SessionStatusChangedPayload>;
