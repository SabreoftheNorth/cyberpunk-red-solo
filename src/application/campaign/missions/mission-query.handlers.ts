import type { Mission } from '@domain/narrative/missions';

import type { MissionRepositoryPort } from '@application/ports/mission-repository.port';

import type { ApplicationResult } from '@application/shared/application-result';

import type { ExecutionContext } from '@application/shared/execution-context';

import type { QueryHandler } from '@application/queries/query';

import type {
  GetMissionQuery,
  ListMissionsQuery,
} from '@application/queries/mission.queries';

export class GetMissionHandler implements QueryHandler<
  GetMissionQuery,
  Mission
> {
  constructor(private readonly missions: MissionRepositoryPort) {}

  execute(
    query: GetMissionQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<Mission>> {
    return this.missions.getById(
      query.parameters.campaignId,
      query.parameters.missionId,
    );
  }
}

export class ListMissionsHandler implements QueryHandler<
  ListMissionsQuery,
  readonly Mission[]
> {
  constructor(private readonly missions: MissionRepositoryPort) {}

  execute(
    query: ListMissionsQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<readonly Mission[]>> {
    return this.missions.listByCampaign(query.parameters.campaignId);
  }
}
