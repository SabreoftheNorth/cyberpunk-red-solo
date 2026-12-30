import type { Chapter } from '@domain/narrative/chapters';

import type { ChapterRepositoryPort } from '@application/ports/chapter-repository.port';

import type { ApplicationResult } from '@application/shared/application-result';

import type { ExecutionContext } from '@application/shared/execution-context';

import type { QueryHandler } from '@application/queries/query';

import type {
  GetChapterQuery,
  ListChaptersQuery,
} from '@application/queries/chapter.queries';

export class GetChapterHandler implements QueryHandler<
  GetChapterQuery,
  Chapter
> {
  constructor(private readonly chapters: ChapterRepositoryPort) {}

  execute(
    query: GetChapterQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<Chapter>> {
    return this.chapters.getById(
      query.parameters.campaignId,
      query.parameters.chapterId,
    );
  }
}

export class ListChaptersHandler implements QueryHandler<
  ListChaptersQuery,
  readonly Chapter[]
> {
  constructor(private readonly chapters: ChapterRepositoryPort) {}

  execute(
    query: ListChaptersQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<readonly Chapter[]>> {
    return this.chapters.listByCampaign(query.parameters.campaignId);
  }
}
