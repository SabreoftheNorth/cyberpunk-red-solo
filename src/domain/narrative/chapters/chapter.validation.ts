import {
  createDomainError,
  failure,
  parseCampaignId,
  parseEntityId,
  success,
  validateChoice,
  validateEntityMetadata,
  validateNumber,
  validateText,
} from '@domain/shared';

import type { Result } from '@domain/shared';

import { CHAPTER_LIMITS, CHAPTER_STATUSES } from './chapter.types';

import type { Chapter, ChapterDetails } from './chapter.types';

export function validateChapterDetails(
  details: ChapterDetails,
): Result<ChapterDetails> {
  const title = validateText(details.title, {
    field: 'title',
    minLength: 1,
    maxLength: CHAPTER_LIMITS.title,
  });

  if (!title.ok) return title;

  const description = validateText(details.description, {
    field: 'description',
    maxLength: CHAPTER_LIMITS.description,
    trim: false,
  });

  if (!description.ok) return description;

  const position = validateNumber(details.position, {
    field: 'position',
    min: CHAPTER_LIMITS.minPosition,
    max: CHAPTER_LIMITS.maxPosition,
    integer: true,
  });

  if (!position.ok) return position;

  const notes = validateText(details.notes, {
    field: 'notes',
    maxLength: CHAPTER_LIMITS.notes,
    trim: false,
  });

  if (!notes.ok) return notes;

  return success({
    title: title.value,
    description: description.value,
    position: position.value,
    notes: notes.value,
  });
}

export function validateChapter(chapter: Chapter): Result<Chapter> {
  const metadata = validateEntityMetadata(chapter);

  if (!metadata.ok) return metadata;

  const id = parseEntityId(chapter.id, 'chapter');

  if (!id.ok) return id;

  const campaignId = parseCampaignId(chapter.campaignId);

  if (!campaignId.ok) return campaignId;

  const status = validateChoice(chapter.status, CHAPTER_STATUSES, 'status');

  if (!status.ok) return status;

  const details = validateChapterDetails(chapter);

  if (!details.ok) return details;

  if (
    id.value !== chapter.id ||
    campaignId.value !== chapter.campaignId ||
    details.value.title !== chapter.title
  ) {
    return failure(
      createDomainError(
        'VALIDATION_ERROR',
        'Chapter contains noncanonical values.',
      ),
    );
  }

  return success(chapter);
}
