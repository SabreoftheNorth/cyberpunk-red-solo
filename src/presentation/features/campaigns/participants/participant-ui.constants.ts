import type { ParticipantStatus } from '@domain/campaign/participants';

export const PARTICIPANT_STATUS_ACTIONS: Record<ParticipantStatus, string> = {
  active: 'Activate',
  inactive: 'Deactivate',
  retired: 'Retire',
};
