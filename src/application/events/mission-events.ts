import type { CampaignEvent } from './campaign-event';

import type {
  MissionId,
  MissionStatus,
  MissionCategory,
  MissionOrigin,
} from '@domain/narrative/missions';

import type { ChapterId } from '@domain/narrative/chapters';

export const MISSION_EVENT_TYPES = [
  'mission.created',
  'mission.updated',
  'mission.status-changed',
] as const;

export type MissionEventType = (typeof MISSION_EVENT_TYPES)[number];

export type MissionCreatedPayload = {
  readonly missionId: MissionId;
  readonly title: string;
  readonly position: number;
  readonly chapterId: ChapterId | null;
  readonly category: MissionCategory;
  readonly origin: MissionOrigin;
  readonly status: MissionStatus;
  readonly revision: number;
};

export type MissionUpdatedPayload = {
  readonly missionId: MissionId;
  readonly previousRevision: number;
  readonly revision: number;
  readonly changedFields: readonly string[];
};

export type MissionStatusChangedPayload = {
  readonly missionId: MissionId;
  readonly previousStatus: MissionStatus;
  readonly status: MissionStatus;
  readonly previousRevision: number;
  readonly revision: number;
};

export type MissionApplicationEvent =
  | CampaignEvent<'mission.created', MissionCreatedPayload>
  | CampaignEvent<'mission.updated', MissionUpdatedPayload>
  | CampaignEvent<'mission.status-changed', MissionStatusChangedPayload>;
