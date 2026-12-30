import type { CampaignCommandDependencies } from '@application/commands/campaign-command-dependencies';

import type { ObjectiveRepositoryPort } from '@application/ports/objective-repository.port';

export interface ObjectiveDependencies extends CampaignCommandDependencies {
  readonly objectives: ObjectiveRepositoryPort;
}
