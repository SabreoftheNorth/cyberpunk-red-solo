import type { CampaignId, Timestamp } from '@domain/shared';

import type { ApplicationResult } from '@application/shared/application-result';

export interface WorkspaceSelectionRepositoryPort {
  getSelectedCampaignId(): Promise<ApplicationResult<CampaignId | null>>;

  setSelectedCampaignId(
    campaignId: CampaignId,
    timestamp: Timestamp,
  ): Promise<ApplicationResult<void>>;

  clearSelectedCampaignId(): Promise<ApplicationResult<void>>;
}
