import type { CampaignId, EntityId, EntityMetadata } from '@domain/shared';

export const CHAPTER_STATUSES = [
  'planned',
  'in-progress',
  'completed',
  'skipped',
] as const;

export const CHAPTER_LIMITS = {
  title: 120,
  description: 10_000,
  notes: 50_000,
  minPosition: 1,
  maxPosition: Number.MAX_SAFE_INTEGER,
} as const;

export type ChapterId = EntityId<'chapter'>;
export type ChapterStatus = (typeof CHAPTER_STATUSES)[number];

export interface ChapterDetails {
  readonly title: string;
  readonly description: string;
  readonly position: number;
  readonly notes: string;
}

export interface Chapter extends EntityMetadata<'chapter'>, ChapterDetails {
  readonly campaignId: CampaignId;
  readonly status: ChapterStatus;
}

export interface CreateChapterInput {
  readonly title: string;
  readonly description?: string;
  readonly position: number;
  readonly notes?: string;
}

export type UpdateChapterInput = Partial<ChapterDetails>;
