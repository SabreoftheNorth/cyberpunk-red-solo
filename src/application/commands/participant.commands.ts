import type { Command } from './command';
import type { CampaignId } from '@domain/shared';

import type {
  ParticipantId,
  ParticipantStatus,
  CreateParticipantInput,
  UpdateParticipantInput,
} from '@domain/campaign/participants';

export interface CreateParticipantPayload {
  readonly campaignId: CampaignId;
  readonly input: CreateParticipantInput;
}

export interface ParticipantMutationPayload {
  readonly campaignId: CampaignId;
  readonly participantId: ParticipantId;
  readonly expectedRevision: number;
}

export interface UpdateParticipantPayload extends ParticipantMutationPayload {
  readonly changes: UpdateParticipantInput;
}

export interface TransitionParticipantPayload extends ParticipantMutationPayload {
  readonly status: ParticipantStatus;
}

export type CreateParticipantCommand = Command<
  'participant.create',
  CreateParticipantPayload
>;

export type UpdateParticipantCommand = Command<
  'participant.update',
  UpdateParticipantPayload
>;

export type TransitionParticipantCommand = Command<
  'participant.transition',
  TransitionParticipantPayload
>;

export type ParticipantCommand =
  | CreateParticipantCommand
  | UpdateParticipantCommand
  | TransitionParticipantCommand;
