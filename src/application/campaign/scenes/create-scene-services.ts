import { SceneCommandHandler } from './scene-command.handler';

import { GetSceneHandler, ListScenesHandler } from './scene-query.handlers';

import type { SceneDependencies } from './scene-dependencies';

export function createSceneServices(dependencies: SceneDependencies) {
  return {
    commands: {
      execute: new SceneCommandHandler(dependencies),
    },
    queries: {
      get: new GetSceneHandler(dependencies.scenes),
      list: new ListScenesHandler(dependencies.scenes),
    },
  };
}

export type SceneServices = ReturnType<typeof createSceneServices>;
