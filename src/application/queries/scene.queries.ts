import type { Query } from './query';
import type { CampaignId } from '@domain/shared';
import type { SceneId } from '@domain/narrative/scenes';

export interface GetSceneParameters {
  readonly campaignId: CampaignId;
  readonly sceneId: SceneId;
}

export interface ListScenesParameters {
  readonly campaignId: CampaignId;
}

export type GetSceneQuery = Query<'scene.get', GetSceneParameters>;

export type ListScenesQuery = Query<'scene.list', ListScenesParameters>;

export type SceneQuery = GetSceneQuery | ListScenesQuery;
