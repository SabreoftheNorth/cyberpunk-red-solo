import { ObjectiveCommandHandler } from './objective-command.handler';

import {
  GetObjectiveHandler,
  ListObjectivesHandler,
} from './objective-query.handlers';

import type { ObjectiveDependencies } from './objective-dependencies';

export function createObjectiveServices(dependencies: ObjectiveDependencies) {
  return {
    commands: {
      execute: new ObjectiveCommandHandler(dependencies),
    },
    queries: {
      get: new GetObjectiveHandler(dependencies.objectives),
      list: new ListObjectivesHandler(dependencies.objectives),
    },
  };
}

export type ObjectiveServices = ReturnType<typeof createObjectiveServices>;
