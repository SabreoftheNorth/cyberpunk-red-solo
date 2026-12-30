import type { CampaignEvent } from './campaign-event';

import type { SceneId, SceneStatus } from '@domain/narrative/scenes';

import type { MissionId } from '@domain/narrative/missions';

export const SCENE_EVENT_TYPES = [
  'scene.created',
  'scene.updated',
  'scene.status-changed',
] as const;

export type SceneEventType = (typeof SCENE_EVENT_TYPES)[number];

export type SceneCreatedPayload = {
  readonly sceneId: SceneId;
  readonly title: string;
  readonly position: number;
  readonly missionId: MissionId | null;
  readonly location: string | null;
  readonly status: SceneStatus;
  readonly revision: number;
};

export type SceneUpdatedPayload = {
  readonly sceneId: SceneId;
  readonly previousRevision: number;
  readonly revision: number;
  readonly changedFields: readonly string[];
};

export type SceneStatusChangedPayload = {
  readonly sceneId: SceneId;
  readonly previousStatus: SceneStatus;
  readonly status: SceneStatus;
  readonly previousRevision: number;
  readonly revision: number;
};

export type SceneApplicationEvent =
  | CampaignEvent<'scene.created', SceneCreatedPayload>
  | CampaignEvent<'scene.updated', SceneUpdatedPayload>
  | CampaignEvent<'scene.status-changed', SceneStatusChangedPayload>;
