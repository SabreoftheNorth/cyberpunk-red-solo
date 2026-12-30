import type { CampaignId, EntityId, EntityMetadata } from '@domain/shared';
import type { MissionId } from '../missions';

export const OBJECTIVE_STATUSES = [
  'pending',
  'in-progress',
  'completed',
  'failed',
  'skipped',
] as const;

export const OBJECTIVE_LIMITS = {
  title: 120,
  description: 10_000,
  outcome: 10_000,
  minPosition: 1,
  maxPosition: Number.MAX_SAFE_INTEGER,
} as const;

export type ObjectiveId = EntityId<'objective'>;
export type ObjectiveStatus = (typeof OBJECTIVE_STATUSES)[number];

export interface ObjectiveDetails {
  readonly missionId: MissionId;
  readonly title: string;
  readonly description: string;
  readonly required: boolean;
  readonly position: number;
  readonly outcome: string;
}

export interface Objective
  extends EntityMetadata<'objective'>, ObjectiveDetails {
  readonly campaignId: CampaignId;
  readonly status: ObjectiveStatus;
}

export interface CreateObjectiveInput {
  readonly missionId: MissionId;
  readonly title: string;
  readonly description?: string;
  readonly required?: boolean;
  readonly position: number;
  readonly outcome?: string;
}

export type UpdateObjectiveInput = Partial<Omit<ObjectiveDetails, 'missionId'>>;
