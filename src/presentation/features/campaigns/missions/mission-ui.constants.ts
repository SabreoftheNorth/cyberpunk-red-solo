import type { MissionStatus } from '@domain/narrative/missions';

export const MISSION_STATUS_ACTIONS: Record<MissionStatus, string> = {
  planned: 'Mark planned',
  available: 'Mark available',
  'in-progress': 'Start',
  suspended: 'Suspend',
  completed: 'Complete',
  failed: 'Mark failed',
  abandoned: 'Abandon',
};
