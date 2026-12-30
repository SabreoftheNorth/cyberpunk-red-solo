import type { Chapter, ChapterId } from '@domain/narrative/chapters';

import type { CampaignId } from '@domain/shared';
import type { ApplicationResult } from '../shared/application-result';

export interface ChapterRepositoryPort {
  create(chapter: Chapter): Promise<ApplicationResult<void>>;

  getById(
    campaignId: CampaignId,
    chapterId: ChapterId,
  ): Promise<ApplicationResult<Chapter>>;

  listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly Chapter[]>>;

  update(
    chapter: Chapter,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>>;
}
