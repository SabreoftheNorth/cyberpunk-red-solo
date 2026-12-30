import type { MissionId } from '../missions';
import type { CampaignId, EntityId, EntityMetadata } from '@domain/shared';

export const SCENE_STATUSES = [
  'planned',
  'in-progress',
  'resolved',
  'skipped',
] as const;

export const SCENE_LIMITS = {
  title: 120,
  description: 10_000,
  location: 200,
  outcome: 10_000,
  minPosition: 1,
  maxPosition: Number.MAX_SAFE_INTEGER,
} as const;

export type SceneId = EntityId<'scene'>;
export type SceneStatus = (typeof SCENE_STATUSES)[number];

export interface SceneDetails {
  readonly missionId?: MissionId;
  readonly location?: string;
  readonly outcome: string;
  readonly title: string;
  readonly description: string;
  readonly position: number;
}

export interface Scene extends EntityMetadata<'scene'>, SceneDetails {
  readonly campaignId: CampaignId;
  readonly status: SceneStatus;
}

export interface CreateSceneInput {
  readonly missionId?: MissionId;
  readonly location?: string;
  readonly outcome?: string;
  readonly title: string;
  readonly description?: string;
  readonly position: number;
}

export type UpdateSceneInput = Partial<
  Omit<SceneDetails, 'missionId' | 'location'>
> & {
  readonly missionId?: MissionId | null;
  readonly location?: string | null;
};
