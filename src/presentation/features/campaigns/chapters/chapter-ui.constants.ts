import type { ChapterStatus } from '@domain/narrative/chapters';

export const CHAPTER_STATUS_ACTIONS: Record<ChapterStatus, string> = {
  planned: 'Mark planned',
  'in-progress': 'Start',
  completed: 'Complete',
  skipped: 'Skip',
};
