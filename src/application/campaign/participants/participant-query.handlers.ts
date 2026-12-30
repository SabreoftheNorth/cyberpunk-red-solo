import type { CampaignParticipant } from '@domain/campaign/participants';

import type { ParticipantRepositoryPort } from '@application/ports/participant-repository.port';

import type { ApplicationResult } from '@application/shared/application-result';

import type { ExecutionContext } from '@application/shared/execution-context';

import type { QueryHandler } from '@application/queries/query';

import type {
  GetParticipantQuery,
  ListParticipantsQuery,
} from '@application/queries/participant.queries';

export class GetParticipantHandler implements QueryHandler<
  GetParticipantQuery,
  CampaignParticipant
> {
  constructor(private readonly participants: ParticipantRepositoryPort) {}

  execute(
    query: GetParticipantQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<CampaignParticipant>> {
    return this.participants.getById(
      query.parameters.campaignId,
      query.parameters.participantId,
    );
  }
}

export class ListParticipantsHandler implements QueryHandler<
  ListParticipantsQuery,
  readonly CampaignParticipant[]
> {
  constructor(private readonly participants: ParticipantRepositoryPort) {}

  execute(
    query: ListParticipantsQuery,
    _context: ExecutionContext,
  ): Promise<ApplicationResult<readonly CampaignParticipant[]>> {
    return this.participants.listByCampaign(query.parameters.campaignId);
  }
}
