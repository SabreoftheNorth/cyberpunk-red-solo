import type { Scene, SceneId } from '@domain/narrative/scenes';

import type { CampaignId } from '@domain/shared';
import type { ApplicationResult } from '../shared/application-result';

export interface SceneRepositoryPort {
  create(scene: Scene): Promise<ApplicationResult<void>>;

  getById(
    campaignId: CampaignId,
    sceneId: SceneId,
  ): Promise<ApplicationResult<Scene>>;

  listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly Scene[]>>;

  update(
    scene: Scene,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>>;
}
