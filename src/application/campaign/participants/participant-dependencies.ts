import type { CampaignCommandDependencies } from '@application/commands/campaign-command-dependencies';

import type { ParticipantRepositoryPort } from '@application/ports/participant-repository.port';

export interface ParticipantDependencies extends CampaignCommandDependencies {
  readonly participants: ParticipantRepositoryPort;
}
