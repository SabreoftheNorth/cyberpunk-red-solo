import type { Command } from './command';
import type { CampaignId } from '@domain/shared';

import type {
  ChapterId,
  ChapterStatus,
  CreateChapterInput,
  UpdateChapterInput,
} from '@domain/narrative/chapters';

export interface CreateChapterPayload {
  readonly campaignId: CampaignId;
  readonly input: CreateChapterInput;
}

export interface ChapterMutationPayload {
  readonly campaignId: CampaignId;
  readonly chapterId: ChapterId;
  readonly expectedRevision: number;
}

export interface UpdateChapterPayload extends ChapterMutationPayload {
  readonly changes: UpdateChapterInput;
}

export interface TransitionChapterPayload extends ChapterMutationPayload {
  readonly status: ChapterStatus;
}

export type CreateChapterCommand = Command<
  'chapter.create',
  CreateChapterPayload
>;

export type UpdateChapterCommand = Command<
  'chapter.update',
  UpdateChapterPayload
>;

export type TransitionChapterCommand = Command<
  'chapter.transition',
  TransitionChapterPayload
>;

export type ChapterCommand =
  CreateChapterCommand | UpdateChapterCommand | TransitionChapterCommand;
