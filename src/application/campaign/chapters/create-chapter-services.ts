import { ChapterCommandHandler } from './chapter-command.handler';

import {
  GetChapterHandler,
  ListChaptersHandler,
} from './chapter-query.handlers';

import type { ChapterDependencies } from './chapter-dependencies';

export function createChapterServices(dependencies: ChapterDependencies) {
  return {
    commands: {
      execute: new ChapterCommandHandler(dependencies),
    },
    queries: {
      get: new GetChapterHandler(dependencies.chapters),
      list: new ListChaptersHandler(dependencies.chapters),
    },
  };
}

export type ChapterServices = ReturnType<typeof createChapterServices>;
