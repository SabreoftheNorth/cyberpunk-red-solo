import { MissionCommandHandler } from './mission-command.handler';

import {
  GetMissionHandler,
  ListMissionsHandler,
} from './mission-query.handlers';

import type { MissionDependencies } from './mission-dependencies';

export function createMissionServices(dependencies: MissionDependencies) {
  return {
    commands: {
      execute: new MissionCommandHandler(dependencies),
    },
    queries: {
      get: new GetMissionHandler(dependencies.missions),
      list: new ListMissionsHandler(dependencies.missions),
    },
  };
}

export type MissionServices = ReturnType<typeof createMissionServices>;
