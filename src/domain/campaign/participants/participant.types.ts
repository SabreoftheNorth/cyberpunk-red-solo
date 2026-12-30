import type { CampaignId, EntityId, EntityMetadata } from '@domain/shared';

export const PARTICIPATION_TYPES = [
  'protagonist',
  'crew-member',
  'companion',
] as const;

export const PARTICIPANT_STATUSES = ['active', 'inactive', 'retired'] as const;

export const PARTICIPANT_LIMITS = {
  name: 120,
  alias: 120,
  role: 120,
  notes: 50_000,
} as const;

export type ParticipantId = EntityId<'participant'>;

export type ParticipationType = (typeof PARTICIPATION_TYPES)[number];

export type ParticipantStatus = (typeof PARTICIPANT_STATUSES)[number];

export interface ParticipantDetails {
  readonly name: string;
  readonly alias?: string;
  readonly role?: string;
  readonly participationType: ParticipationType;
  readonly notes: string;
}

export interface CampaignParticipant
  extends EntityMetadata<'participant'>, ParticipantDetails {
  readonly campaignId: CampaignId;
  readonly status: ParticipantStatus;
}

export interface CreateParticipantInput {
  readonly name: string;
  readonly alias?: string;
  readonly role?: string;
  readonly participationType: ParticipationType;
  readonly notes?: string;
}

export interface UpdateParticipantInput {
  readonly name?: string;
  readonly alias?: string | null;
  readonly role?: string | null;
  readonly participationType?: ParticipationType;
  readonly notes?: string;
}
