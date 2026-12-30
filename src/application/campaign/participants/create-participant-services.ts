import { ParticipantCommandHandler } from './participant-command.handler';

import {
  GetParticipantHandler,
  ListParticipantsHandler,
} from './participant-query.handlers';

import type { ParticipantDependencies } from './participant-dependencies';

export function createParticipantServices(
  dependencies: ParticipantDependencies,
) {
  return {
    commands: {
      execute: new ParticipantCommandHandler(dependencies),
    },
    queries: {
      get: new GetParticipantHandler(dependencies.participants),
      list: new ListParticipantsHandler(dependencies.participants),
    },
  };
}

export type ParticipantServices = ReturnType<typeof createParticipantServices>;
