import type { Scene } from '@domain/narrative/scenes';

import type { SceneRepositoryPort } from '@application/ports/scene-repository.port';

import type { ApplicationResult } from '@application/shared/application-result';

import type { ExecutionContext } from '@application/shared/execution-context';

import type { QueryHandler } from '@application/queries/query';

import type {
  GetSceneQuery,
  ListScenesQuery,
} from '@application/queries/scene.queries';

export class GetSceneHandler implements QueryHandler<GetSceneQuery, Scene> {
  constructor(private readonly scenes: SceneRepositoryPort) {}

  execute(
    query: GetSceneQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<Scene>> {
    return this.scenes.getById(
      query.parameters.campaignId,
      query.parameters.sceneId,
    );
  }
}

export class ListScenesHandler implements QueryHandler<
  ListScenesQuery,
  readonly Scene[]
> {
  constructor(private readonly scenes: SceneRepositoryPort) {}

  execute(
    query: ListScenesQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<readonly Scene[]>> {
    return this.scenes.listByCampaign(query.parameters.campaignId);
  }
}
