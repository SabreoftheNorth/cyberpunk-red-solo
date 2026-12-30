import type { Query } from './query';
import type { CampaignId } from '@domain/shared';
import type { ChapterId } from '@domain/narrative/chapters';

export interface GetChapterParameters {
  readonly campaignId: CampaignId;
  readonly chapterId: ChapterId;
}

export interface ListChaptersParameters {
  readonly campaignId: CampaignId;
}

export type GetChapterQuery = Query<'chapter.get', GetChapterParameters>;

export type ListChaptersQuery = Query<'chapter.list', ListChaptersParameters>;

export type ChapterQuery = GetChapterQuery | ListChaptersQuery;
