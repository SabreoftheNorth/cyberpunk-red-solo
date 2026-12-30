import type { CampaignCommandDependencies } from '@application/commands/campaign-command-dependencies';

import type { ChapterRepositoryPort } from '@application/ports/chapter-repository.port';

export interface ChapterDependencies extends CampaignCommandDependencies {
  readonly chapters: ChapterRepositoryPort;
}
