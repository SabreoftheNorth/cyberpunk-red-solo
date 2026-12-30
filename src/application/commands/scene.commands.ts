import type { Command } from './command';
import type { CampaignId } from '@domain/shared';

import type {
  SceneId,
  SceneStatus,
  CreateSceneInput,
  UpdateSceneInput,
} from '@domain/narrative/scenes';

export interface CreateScenePayload {
  readonly campaignId: CampaignId;
  readonly input: CreateSceneInput;
}

export interface SceneMutationPayload {
  readonly campaignId: CampaignId;
  readonly sceneId: SceneId;
  readonly expectedRevision: number;
}

export interface UpdateScenePayload extends SceneMutationPayload {
  readonly changes: UpdateSceneInput;
}

export interface TransitionScenePayload extends SceneMutationPayload {
  readonly status: SceneStatus;
}

export type CreateSceneCommand = Command<'scene.create', CreateScenePayload>;

export type UpdateSceneCommand = Command<'scene.update', UpdateScenePayload>;

export type TransitionSceneCommand = Command<
  'scene.transition',
  TransitionScenePayload
>;

export type SceneCommand =
  CreateSceneCommand | UpdateSceneCommand | TransitionSceneCommand;
