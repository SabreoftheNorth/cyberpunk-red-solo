import type { Session, SessionId } from '@domain/narrative/sessions';

import type { CampaignId } from '@domain/shared';
import type { ApplicationResult } from '../shared/application-result';

export interface SessionRepositoryPort {
  create(session: Session): Promise<ApplicationResult<void>>;

  getById(
    campaignId: CampaignId,
    sessionId: SessionId,
  ): Promise<ApplicationResult<Session>>;

  listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly Session[]>>;

  update(
    session: Session,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>>;
}
