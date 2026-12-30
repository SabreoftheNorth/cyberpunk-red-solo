import type { ObjectiveStatus } from '@domain/narrative/objectives';

export const OBJECTIVE_STATUS_ACTIONS: Record<ObjectiveStatus, string> = {
  pending: 'Mark pending',
  'in-progress': 'Start',
  completed: 'Complete',
  failed: 'Mark failed',
  skipped: 'Skip',
};
