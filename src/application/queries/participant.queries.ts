import type { Query } from './query';
import type { CampaignId } from '@domain/shared';
import type { ParticipantId } from '@domain/campaign/participants';

export interface GetParticipantParameters {
  readonly campaignId: CampaignId;
  readonly participantId: ParticipantId;
}

export interface ListParticipantsParameters {
  readonly campaignId: CampaignId;
}

export type GetParticipantQuery = Query<
  'participant.get',
  GetParticipantParameters
>;

export type ListParticipantsQuery = Query<
  'participant.list',
  ListParticipantsParameters
>;

export type ParticipantQuery = GetParticipantQuery | ListParticipantsQuery;
