import type { CampaignEventRepositoryPort } from '@application/ports/campaign-event-repository.port';

import type { CampaignEvent } from '@application/events/campaign-event';

import { createApplicationError } from '@application/shared/application-error';

import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { parseCampaignId } from '@domain/shared/entity-id';

import type { CampaignId } from '@domain/shared/entity-id';

import { campaignEventSchema } from '../schemas/campaign-event.schema';

import type { SoloDatabase } from '../database/solo-database';

import { toPersistenceError } from '../database/persistence-error';

export class DexieCampaignEventRepository implements CampaignEventRepositoryPort {
  constructor(private readonly database: SoloDatabase) {}

  async append(event: CampaignEvent): Promise<ApplicationResult<void>> {
    try {
      const parsed = campaignEventSchema.safeParse(event);

      if (!parsed.success) {
        return applicationFailure(
          createApplicationError(
            'VALIDATION_ERROR',
            'Campaign event is invalid.',
            {
              issueCount: parsed.error.issues.length,
            },
          ),
        );
      }

      const snapshot = structuredClone(parsed.data);

      await this.database.campaignEvents.add(snapshot);

      return applicationSuccess(undefined);
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'campaignEvent.append'),
      );
    }
  }

  async listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly CampaignEvent[]>> {
    const id = parseCampaignId(campaignId);

    if (!id.ok) {
      return applicationFailure(
        createApplicationError(
          'VALIDATION_ERROR',
          'Campaign identifier is invalid.',
        ),
      );
    }

    try {
      const records = await this.database.campaignEvents
        .where('campaignId')
        .equals(id.value)
        .toArray();

      const events: CampaignEvent[] = [];

      for (const record of records) {
        const parsed = campaignEventSchema.safeParse(record);

        if (!parsed.success) {
          return applicationFailure(
            createApplicationError(
              'PERSISTENCE_ERROR',
              'Stored campaign event is invalid.',
              {
                issueCount: parsed.error.issues.length,
              },
            ),
          );
        }

        events.push(parsed.data);
      }

      events.sort((first, second) => {
        if (first.occurredAt < second.occurredAt) {
          return -1;
        }

        if (first.occurredAt > second.occurredAt) {
          return 1;
        }

        if (first.id < second.id) {
          return -1;
        }

        if (first.id > second.id) {
          return 1;
        }

        return 0;
      });

      return applicationSuccess(events);
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'campaignEvent.listByCampaign'),
      );
    }
  }
}
