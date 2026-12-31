import type { Query } from './query';
import type { CampaignId } from '@domain/shared';
import type { SessionId } from '@domain/narrative/sessions';

export interface GetSessionParameters {
  readonly campaignId: CampaignId;
  readonly sessionId: SessionId;
}

export interface ListSessionsParameters {
  readonly campaignId: CampaignId;
}

export type GetSessionQuery = Query<'session.get', GetSessionParameters>;

export type ListSessionsQuery = Query<'session.list', ListSessionsParameters>;

export type GetActiveSessionQuery = Query<
  'session.get-active',
  ListSessionsParameters
>;
export type SessionQuery =
  GetSessionQuery | ListSessionsQuery | GetActiveSessionQuery;
