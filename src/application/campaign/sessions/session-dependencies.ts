import type { CampaignCommandDependencies } from '@application/commands/campaign-command-dependencies';

import type { SessionRepositoryPort } from '@application/ports/session-repository.port';

export interface SessionDependencies extends CampaignCommandDependencies {
  readonly sessions: SessionRepositoryPort;
}
