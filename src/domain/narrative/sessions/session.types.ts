import type {
  CampaignId,
  EntityId,
  EntityMetadata,
  Timestamp,
} from '@domain/shared';
import type { MissionId } from '@domain/narrative/missions';
import type { SceneId } from '@domain/narrative/scenes';

export type SessionId = EntityId<'session'>;

export const SESSION_STATUSES = [
  'planned',
  'in-progress',
  'paused',
  'ended',
  'cancelled',
] as const;

export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const SESSION_LIMITS = {
  title: 120,
  summary: 10000,
  notes: 50000,
  minNumber: 1,
  maxNumber: Number.MAX_SAFE_INTEGER,
} as const;

export interface SessionDetails {
  readonly title: string;
  readonly number: number;
  readonly summary: string;
  readonly notes: string;
  readonly missionIds: readonly MissionId[];
  readonly sceneIds: readonly SceneId[];
}

export type SessionLifecycle =
  | {
      readonly status: 'planned';
      readonly startedAt?: never;
      readonly endedAt?: never;
    }
  | {
      readonly status: 'in-progress' | 'paused';
      readonly startedAt: Timestamp;
      readonly endedAt?: never;
    }
  | {
      readonly status: 'ended';
      readonly startedAt: Timestamp;
      readonly endedAt: Timestamp;
    }
  | {
      readonly status: 'cancelled';
      readonly startedAt?: Timestamp;
      readonly endedAt: Timestamp;
    };

export type Session = EntityMetadata<'session'> &
  SessionDetails &
  SessionLifecycle & {
    readonly campaignId: CampaignId;
  };

export interface CreateSessionInput {
  readonly title: string;
  readonly number: number;
  readonly summary?: string;
  readonly notes?: string;
  readonly missionIds?: readonly MissionId[];
  readonly sceneIds?: readonly SceneId[];
}

export type UpdateSessionInput = Partial<SessionDetails>;
