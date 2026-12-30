import type { ChapterId } from '../chapters';
import type { CampaignId, EntityId, EntityMetadata } from '@domain/shared';

export const MISSION_STATUSES = [
  'planned',
  'available',
  'in-progress',
  'suspended',
  'completed',
  'failed',
  'abandoned',
] as const;

export const MISSION_CATEGORIES = ['main', 'side', 'gig', 'custom'] as const;

export const MISSION_ORIGINS = ['authored', 'generated', 'mixed'] as const;

export type MissionCategory = (typeof MISSION_CATEGORIES)[number];
export type MissionOrigin = (typeof MISSION_ORIGINS)[number];

export const MISSION_LIMITS = {
  title: 120,
  description: 10_000,
  notes: 50_000,
  outcome: 10_000,
  minPosition: 1,
  maxPosition: Number.MAX_SAFE_INTEGER,
} as const;

export type MissionId = EntityId<'mission'>;
export type MissionStatus = (typeof MISSION_STATUSES)[number];

export interface MissionDetails {
  readonly chapterId?: ChapterId;
  readonly category: MissionCategory;
  readonly origin: MissionOrigin;
  readonly outcome: string;
  readonly title: string;
  readonly description: string;
  readonly position: number;
  readonly notes: string;
}

export interface Mission extends EntityMetadata<'mission'>, MissionDetails {
  readonly campaignId: CampaignId;
  readonly status: MissionStatus;
}

export interface CreateMissionInput {
  readonly chapterId?: ChapterId;
  readonly category: MissionCategory;
  readonly origin: MissionOrigin;
  readonly outcome?: string;
  readonly title: string;
  readonly description?: string;
  readonly position: number;
  readonly notes?: string;
}

export type UpdateMissionInput = Partial<Omit<MissionDetails, 'chapterId'>> & {
  readonly chapterId?: ChapterId | null;
};
