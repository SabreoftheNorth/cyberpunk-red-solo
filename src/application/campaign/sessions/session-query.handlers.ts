import type { Session } from '@domain/narrative/sessions';

import type { SessionRepositoryPort } from '@application/ports/session-repository.port';

import { applicationSuccess } from '@application/shared/application-result';
import type { ApplicationResult } from '@application/shared/application-result';

import type { ExecutionContext } from '@application/shared/execution-context';

import type { QueryHandler } from '@application/queries/query';

import type {
  GetSessionQuery,
  GetActiveSessionQuery,
  ListSessionsQuery,
} from '@application/queries/session.queries';

export class GetSessionHandler implements QueryHandler<
  GetSessionQuery,
  Session
> {
  constructor(private readonly sessions: SessionRepositoryPort) {}

  execute(
    query: GetSessionQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<Session>> {
    return this.sessions.getById(
      query.parameters.campaignId,
      query.parameters.sessionId,
    );
  }
}

export class ListSessionsHandler implements QueryHandler<
  ListSessionsQuery,
  readonly Session[]
> {
  constructor(private readonly sessions: SessionRepositoryPort) {}

  execute(
    query: ListSessionsQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<readonly Session[]>> {
    return this.sessions.listByCampaign(query.parameters.campaignId);
  }
}

export class GetActiveSessionHandler implements QueryHandler<
  GetActiveSessionQuery,
  Session | null
> {
  constructor(private readonly sessions: SessionRepositoryPort) {}
  async execute(
    query: GetActiveSessionQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<Session | null>> {
    const result = await this.sessions.listByCampaign(
      query.parameters.campaignId,
    );
    if (!result.ok) return result;
    return applicationSuccess(
      result.value.find((session) => session.status === 'in-progress') ?? null,
    );
  }
}
