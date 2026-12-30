import type { CampaignEvent } from './campaign-event';

import type {
  ObjectiveId,
  ObjectiveStatus,
} from '@domain/narrative/objectives';

import type { MissionId } from '@domain/narrative/missions';

export const OBJECTIVE_EVENT_TYPES = [
  'objective.created',
  'objective.updated',
  'objective.status-changed',
] as const;

export type ObjectiveEventType = (typeof OBJECTIVE_EVENT_TYPES)[number];

export type ObjectiveCreatedPayload = {
  readonly objectiveId: ObjectiveId;
  readonly title: string;
  readonly position: number;
  readonly missionId: MissionId;
  readonly required: boolean;
  readonly status: ObjectiveStatus;
  readonly revision: number;
};

export type ObjectiveUpdatedPayload = {
  readonly objectiveId: ObjectiveId;
  readonly previousRevision: number;
  readonly revision: number;
  readonly changedFields: readonly string[];
};

export type ObjectiveStatusChangedPayload = {
  readonly objectiveId: ObjectiveId;
  readonly previousStatus: ObjectiveStatus;
  readonly status: ObjectiveStatus;
  readonly previousRevision: number;
  readonly revision: number;
};

export type ObjectiveApplicationEvent =
  | CampaignEvent<'objective.created', ObjectiveCreatedPayload>
  | CampaignEvent<'objective.updated', ObjectiveUpdatedPayload>
  | CampaignEvent<'objective.status-changed', ObjectiveStatusChangedPayload>;
