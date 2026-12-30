import type { CampaignEvent } from './campaign-event';

import type {
  ParticipantId,
  ParticipantStatus,
  ParticipationType,
} from '@domain/campaign/participants';

export const PARTICIPANT_EVENT_TYPES = [
  'participant.created',
  'participant.updated',
  'participant.status-changed',
] as const;

export type ParticipantEventType = (typeof PARTICIPANT_EVENT_TYPES)[number];

export type ParticipantCreatedPayload = {
  readonly participantId: ParticipantId;
  readonly name: string;
  readonly participationType: ParticipationType;
  readonly status: ParticipantStatus;
  readonly revision: number;
};

export type ParticipantUpdatedPayload = {
  readonly participantId: ParticipantId;
  readonly previousRevision: number;
  readonly revision: number;
  readonly changedFields: readonly string[];
};

export type ParticipantStatusChangedPayload = {
  readonly participantId: ParticipantId;
  readonly previousStatus: ParticipantStatus;
  readonly status: ParticipantStatus;
  readonly previousRevision: number;
  readonly revision: number;
};

export type ParticipantApplicationEvent =
  | CampaignEvent<'participant.created', ParticipantCreatedPayload>
  | CampaignEvent<'participant.updated', ParticipantUpdatedPayload>
  | CampaignEvent<
      'participant.status-changed',
      ParticipantStatusChangedPayload
    >;
