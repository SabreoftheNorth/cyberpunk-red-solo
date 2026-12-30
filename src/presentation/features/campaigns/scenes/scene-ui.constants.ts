import type { SceneStatus } from '@domain/narrative/scenes';

export const SCENE_STATUS_ACTIONS: Record<SceneStatus, string> = {
  planned: 'Mark planned',
  'in-progress': 'Start',
  resolved: 'Resolve',
  skipped: 'Skip',
};
