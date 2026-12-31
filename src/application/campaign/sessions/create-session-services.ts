import { SessionCommandHandler } from './session-command.handler';

import {
  GetSessionHandler,
  ListSessionsHandler,
  GetActiveSessionHandler,
} from './session-query.handlers';

import type { SessionDependencies } from './session-dependencies';

export function createSessionServices(dependencies: SessionDependencies) {
  return {
    commands: {
      execute: new SessionCommandHandler(dependencies),
    },
    queries: {
      get: new GetSessionHandler(dependencies.sessions),
      list: new ListSessionsHandler(dependencies.sessions),
      getActive: new GetActiveSessionHandler(dependencies.sessions),
    },
  };
}

export type SessionServices = ReturnType<typeof createSessionServices>;
