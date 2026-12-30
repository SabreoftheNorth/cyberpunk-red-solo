import {
  createDomainError,
  createEntityMetadata,
  failure,
  parseCampaignId,
  reviseEntityMetadata,
  success,
  validateChoice,
} from '@domain/shared';

import type { CampaignId, Result, Timestamp } from '@domain/shared';

import { CHAPTER_STATUSES } from './chapter.types';

import type {
  Chapter,
  ChapterId,
  ChapterStatus,
  CreateChapterInput,
  UpdateChapterInput,
} from './chapter.types';

import { validateChapter, validateChapterDetails } from './chapter.validation';

export function createChapter(
  id: ChapterId,
  campaignId: CampaignId,
  input: CreateChapterInput,
  timestamp: Timestamp,
): Result<Chapter> {
  const owner = parseCampaignId(campaignId);

  if (!owner.ok) return owner;

  const metadata = createEntityMetadata(id, timestamp);

  if (!metadata.ok) return metadata;

  const details = validateChapterDetails({
    title: input.title,
    description: input.description ?? '',
    position: input.position,
    notes: input.notes ?? '',
  });

  if (!details.ok) return details;

  return validateChapter({
    ...metadata.value,
    ...details.value,
    campaignId: owner.value,
    status: 'planned',
  });
}

export function updateChapter(
  chapter: Chapter,
  input: UpdateChapterInput,
  timestamp: Timestamp,
): Result<Chapter> {
  const current = validateChapter(chapter);

  if (!current.ok) return current;

  const details = validateChapterDetails({
    title: input.title ?? chapter.title,
    description: input.description ?? chapter.description,
    position: input.position ?? chapter.position,
    notes: input.notes ?? chapter.notes,
  });

  if (!details.ok) return details;

  const metadata = reviseEntityMetadata(
    {
      id: chapter.id,
      createdAt: chapter.createdAt,
      updatedAt: chapter.updatedAt,
      revision: chapter.revision,
    },
    timestamp,
  );

  if (!metadata.ok) return metadata;

  return success({
    ...metadata.value,
    ...details.value,
    campaignId: chapter.campaignId,
    status: chapter.status,
  });
}

export function canTransitionChapter(
  from: ChapterStatus,
  to: ChapterStatus,
): boolean {
  return (
    CHAPTER_STATUSES.includes(from) &&
    CHAPTER_STATUSES.includes(to) &&
    from !== to
  );
}

export function transitionChapter(
  chapter: Chapter,
  target: ChapterStatus,
  timestamp: Timestamp,
): Result<Chapter> {
  const current = validateChapter(chapter);

  if (!current.ok) return current;

  const status = validateChoice(target, CHAPTER_STATUSES, 'status');

  if (!status.ok) return status;

  if (!canTransitionChapter(chapter.status, target)) {
    return failure(
      createDomainError(
        'INVALID_STATE',
        'Chapter already has the requested status.',
      ),
    );
  }

  const metadata = reviseEntityMetadata(
    {
      id: chapter.id,
      createdAt: chapter.createdAt,
      updatedAt: chapter.updatedAt,
      revision: chapter.revision,
    },
    timestamp,
  );

  if (!metadata.ok) return metadata;

  return success({
    ...chapter,
    ...metadata.value,
    status: status.value,
  });
}

export function compareChapters(first: Chapter, second: Chapter): number {
  if (first.position !== second.position) {
    return first.position < second.position ? -1 : 1;
  }

  if (first.createdAt < second.createdAt) return -1;
  if (first.createdAt > second.createdAt) return 1;
  if (first.id < second.id) return -1;
  if (first.id > second.id) return 1;

  return 0;
}
