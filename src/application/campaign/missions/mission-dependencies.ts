import type { CampaignCommandDependencies } from '@application/commands/campaign-command-dependencies';

import type { MissionRepositoryPort } from '@application/ports/mission-repository.port';

export interface MissionDependencies extends CampaignCommandDependencies {
  readonly missions: MissionRepositoryPort;
}
