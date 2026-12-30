import type {
  CampaignParticipant,
  ParticipantId,
} from '@domain/campaign/participants';

import type { CampaignId } from '@domain/shared';
import type { ApplicationResult } from '../shared/application-result';

export interface ParticipantRepositoryPort {
  create(participant: CampaignParticipant): Promise<ApplicationResult<void>>;

  getById(
    campaignId: CampaignId,
    participantId: ParticipantId,
  ): Promise<ApplicationResult<CampaignParticipant>>;

  listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly CampaignParticipant[]>>;

  update(
    participant: CampaignParticipant,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>>;
}
