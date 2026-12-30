import type { Objective } from '@domain/narrative/objectives';

import type { ObjectiveRepositoryPort } from '@application/ports/objective-repository.port';

import type { ApplicationResult } from '@application/shared/application-result';

import type { ExecutionContext } from '@application/shared/execution-context';

import type { QueryHandler } from '@application/queries/query';

import type {
  GetObjectiveQuery,
  ListObjectivesQuery,
} from '@application/queries/objective.queries';

export class GetObjectiveHandler implements QueryHandler<
  GetObjectiveQuery,
  Objective
> {
  constructor(private readonly objectives: ObjectiveRepositoryPort) {}

  execute(
    query: GetObjectiveQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<Objective>> {
    return this.objectives.getById(
      query.parameters.campaignId,
      query.parameters.objectiveId,
    );
  }
}

export class ListObjectivesHandler implements QueryHandler<
  ListObjectivesQuery,
  readonly Objective[]
> {
  constructor(private readonly objectives: ObjectiveRepositoryPort) {}

  execute(
    query: ListObjectivesQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<readonly Objective[]>> {
    return this.objectives.listByCampaign(query.parameters.campaignId);
  }
}
