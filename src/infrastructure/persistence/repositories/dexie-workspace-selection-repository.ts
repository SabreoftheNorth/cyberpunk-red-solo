import { parseCampaignId } from '@domain/shared';
import type { CampaignId, Timestamp } from '@domain/shared';

import type { WorkspaceSelectionRepositoryPort } from '@application/ports/workspace-selection-repository.port';

import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import type { SoloDatabase } from '../database/solo-database';
import { toPersistenceError } from '../database/persistence-error';
import { metadataRecordSchema } from '../schemas/metadata.schema';

export const SELECTED_CAMPAIGN_KEY = 'workspace.selected-campaign-id';

export class DexieWorkspaceSelectionRepository implements WorkspaceSelectionRepositoryPort {
  constructor(private readonly database: SoloDatabase) {}

  async getSelectedCampaignId(): Promise<ApplicationResult<CampaignId | null>> {
    try {
      const record = await this.database.metadata.get(SELECTED_CAMPAIGN_KEY);

      if (record === undefined) {
        return applicationSuccess(null);
      }

      const parsed = metadataRecordSchema.safeParse(record);

      if (!parsed.success) {
        return applicationFailure(
          createApplicationError(
            'PERSISTENCE_ERROR',
            'Stored workspace selection is invalid.',
          ),
        );
      }

      const identifier = parseCampaignId(parsed.data.value);

      if (
        !identifier.ok ||
        identifier.value !== parsed.data.value ||
        parsed.data.key !== SELECTED_CAMPAIGN_KEY
      ) {
        return applicationFailure(
          createApplicationError(
            'PERSISTENCE_ERROR',
            'Stored campaign selection identifier is invalid.',
          ),
        );
      }

      return applicationSuccess(identifier.value);
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'workspace.selection.get'),
      );
    }
  }

  async setSelectedCampaignId(
    campaignId: CampaignId,
    timestamp: Timestamp,
  ): Promise<ApplicationResult<void>> {
    try {
      const identifier = parseCampaignId(campaignId);

      if (!identifier.ok) {
        return applicationFailure(
          createApplicationError(
            'VALIDATION_ERROR',
            'Invalid campaign selection identifier.',
          ),
        );
      }

      const record = metadataRecordSchema.safeParse({
        key: SELECTED_CAMPAIGN_KEY,
        value: identifier.value,
        updatedAt: timestamp,
      });

      if (!record.success) {
        return applicationFailure(
          createApplicationError(
            'VALIDATION_ERROR',
            'Invalid workspace selection metadata.',
          ),
        );
      }

      await this.database.metadata.put(record.data);

      return applicationSuccess(undefined);
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'workspace.selection.set'),
      );
    }
  }

  async clearSelectedCampaignId(): Promise<ApplicationResult<void>> {
    try {
      await this.database.metadata.delete(SELECTED_CAMPAIGN_KEY);

      return applicationSuccess(undefined);
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'workspace.selection.clear'),
      );
    }
  }
}
