import type { CampaignEvent } from './campaign-event';

import type { ChapterId, ChapterStatus } from '@domain/narrative/chapters';

export const PARTICIPANT_EVENT_TYPES = [
  'chapter.created',
  'chapter.updated',
  'chapter.status-changed',
] as const;

export type ChapterEventType = (typeof PARTICIPANT_EVENT_TYPES)[number];

export type ChapterCreatedPayload = {
  readonly chapterId: ChapterId;
  readonly title: string;
  readonly position: number;
  readonly status: ChapterStatus;
  readonly revision: number;
};

export type ChapterUpdatedPayload = {
  readonly chapterId: ChapterId;
  readonly previousRevision: number;
  readonly revision: number;
  readonly changedFields: readonly string[];
};

export type ChapterStatusChangedPayload = {
  readonly chapterId: ChapterId;
  readonly previousStatus: ChapterStatus;
  readonly status: ChapterStatus;
  readonly previousRevision: number;
  readonly revision: number;
};

export type ChapterApplicationEvent =
  | CampaignEvent<'chapter.created', ChapterCreatedPayload>
  | CampaignEvent<'chapter.updated', ChapterUpdatedPayload>
  | CampaignEvent<'chapter.status-changed', ChapterStatusChangedPayload>;
