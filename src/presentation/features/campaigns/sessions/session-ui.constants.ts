import type { SessionStatus } from '@domain/narrative/sessions';
export const SESSION_STATUS_ACTIONS: Record<SessionStatus, string> = {
  planned: 'Planned',
  'in-progress': 'Start / resume',
  paused: 'Pause',
  ended: 'End',
  cancelled: 'Cancel session',
};
