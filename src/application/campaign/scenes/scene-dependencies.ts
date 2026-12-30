import type { CampaignCommandDependencies } from '@application/commands/campaign-command-dependencies';

import type { SceneRepositoryPort } from '@application/ports/scene-repository.port';

export interface SceneDependencies extends CampaignCommandDependencies {
  readonly scenes: SceneRepositoryPort;
}
