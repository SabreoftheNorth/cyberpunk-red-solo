import { parseCampaignId } from '@domain/shared';
import type { CampaignId, Timestamp } from '@domain/shared';
import {
  emptyNarrativeSelection,
  parseNarrativeSelection,
} from '@application/campaign/workspace/narrative-workspace';
import type {
  NarrativeSelection,
  NarrativeSelectionRepository,
} from '@application/campaign/workspace/narrative-workspace';
import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';
import type { ApplicationResult } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';
import type { SoloDatabase } from '../database/solo-database';
import { toPersistenceError } from '../database/persistence-error';
import { metadataRecordSchema } from '../schemas/metadata.schema';
export class DexieNarrativeSelectionRepository implements NarrativeSelectionRepository {
  constructor(private readonly database: SoloDatabase) {}
  async get(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<NarrativeSelection>> {
    const id = parseCampaignId(campaignId);
    if (!id.ok)
      return applicationFailure(
        createApplicationError(
          'VALIDATION_ERROR',
          'Invalid campaign identifier.',
        ),
      );
    try {
      const record = await this.database.metadata.get(
        `workspace.narrative.${id.value}`,
      );
      if (!record) return applicationSuccess({ ...emptyNarrativeSelection });
      const parsed = metadataRecordSchema.safeParse(record);
      if (!parsed.success)
        return applicationFailure(
          createApplicationError(
            'PERSISTENCE_ERROR',
            'Invalid narrative metadata.',
          ),
        );
      const selection = parseNarrativeSelection(JSON.parse(parsed.data.value));
      if (!selection || JSON.stringify(selection) !== parsed.data.value)
        return applicationFailure(
          createApplicationError(
            'PERSISTENCE_ERROR',
            'Invalid narrative selection.',
          ),
        );
      return applicationSuccess(selection);
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'workspace.narrative.get'),
      );
    }
  }
  async set(
    campaignId: CampaignId,
    selection: NarrativeSelection,
    timestamp: Timestamp,
  ): Promise<ApplicationResult<void>> {
    const id = parseCampaignId(campaignId);
    const parsed = parseNarrativeSelection(selection);
    if (!id.ok || !parsed)
      return applicationFailure(
        createApplicationError(
          'VALIDATION_ERROR',
          'Invalid narrative selection.',
        ),
      );
    const record = metadataRecordSchema.safeParse({
      key: `workspace.narrative.${id.value}`,
      value: JSON.stringify(parsed),
      updatedAt: timestamp,
    });
    if (!record.success)
      return applicationFailure(
        createApplicationError(
          'VALIDATION_ERROR',
          'Invalid narrative metadata.',
        ),
      );
    try {
      await this.database.metadata.put(record.data);
      return applicationSuccess(undefined);
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'workspace.narrative.set'),
      );
    }
  }
}
