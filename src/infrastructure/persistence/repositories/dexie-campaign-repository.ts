import type { CampaignRepositoryPort } from '@application/ports/campaign-repository.port';

import { createApplicationError } from '@application/shared/application-error';

import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import type { Campaign } from '@domain/campaign';

import { parseCampaignId } from '@domain/shared';

import type { CampaignId } from '@domain/shared';

import { campaignSchema } from '../schemas/campaign.schema';

import type { SoloDatabase } from '../database/solo-database';

import { toPersistenceError } from '../database/persistence-error';

function parseIncomingCampaign(
  campaign: Campaign,
): ApplicationResult<Campaign> {
  const parsed = campaignSchema.safeParse(campaign);

  if (!parsed.success) {
    return applicationFailure(
      createApplicationError(
        'VALIDATION_ERROR',
        'Incoming campaign is invalid.',
        { issueCount: parsed.error.issues.length },
      ),
    );
  }

  return applicationSuccess(parsed.data);
}

function parseStoredCampaign(record: unknown): ApplicationResult<Campaign> {
  const parsed = campaignSchema.safeParse(record);

  if (!parsed.success) {
    return applicationFailure(
      createApplicationError(
        'PERSISTENCE_ERROR',
        'Stored campaign is invalid.',
        { issueCount: parsed.error.issues.length },
      ),
    );
  }

  return applicationSuccess(parsed.data);
}

function campaignNotFound(id: CampaignId): ApplicationResult<never> {
  return applicationFailure(
    createApplicationError('NOT_FOUND', 'Campaign was not found.', {
      campaignId: id,
    }),
  );
}

export class DexieCampaignRepository implements CampaignRepositoryPort {
  constructor(private readonly database: SoloDatabase) {}

  async create(campaign: Campaign): Promise<ApplicationResult<void>> {
    try {
      const parsed = parseIncomingCampaign(campaign);

      if (!parsed.ok) {
        return parsed;
      }

      if (
        parsed.value.revision !== 1 ||
        parsed.value.status !== 'draft' ||
        parsed.value.createdAt !== parsed.value.updatedAt
      ) {
        return applicationFailure(
          createApplicationError(
            'VALIDATION_ERROR',
            'New campaign metadata or lifecycle is invalid.',
          ),
        );
      }

      await this.database.campaigns.add(structuredClone(parsed.value));

      return applicationSuccess(undefined);
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'campaign.create'));
    }
  }

  async getById(id: CampaignId): Promise<ApplicationResult<Campaign>> {
    const identifier = parseCampaignId(id);

    if (!identifier.ok) {
      return applicationFailure(
        createApplicationError(
          'VALIDATION_ERROR',
          'Campaign identifier is invalid.',
        ),
      );
    }

    try {
      const record = await this.database.campaigns.get(identifier.value);

      if (record === undefined) {
        return campaignNotFound(identifier.value);
      }

      const parsed = parseStoredCampaign(record);

      if (!parsed.ok) {
        return parsed;
      }

      if (parsed.value.id !== identifier.value) {
        return applicationFailure(
          createApplicationError(
            'PERSISTENCE_ERROR',
            'Stored campaign identifier is inconsistent.',
          ),
        );
      }

      return parsed;
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'campaign.getById'));
    }
  }

  async list(): Promise<ApplicationResult<readonly Campaign[]>> {
    try {
      const records = await this.database.campaigns.toArray();

      const campaigns: Campaign[] = [];

      for (const record of records) {
        const parsed = parseStoredCampaign(record);

        if (!parsed.ok) {
          return parsed;
        }

        campaigns.push(parsed.value);
      }

      campaigns.sort((first, second) => {
        if (first.createdAt < second.createdAt) {
          return -1;
        }

        if (first.createdAt > second.createdAt) {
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

      return applicationSuccess(campaigns);
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'campaign.list'));
    }
  }

  async update(
    campaign: Campaign,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>> {
    try {
      if (
        !Number.isSafeInteger(expectedRevision) ||
        expectedRevision < 1 ||
        expectedRevision >= Number.MAX_SAFE_INTEGER
      ) {
        return applicationFailure(
          createApplicationError(
            'VALIDATION_ERROR',
            'Expected campaign revision is invalid.',
          ),
        );
      }

      const parsed = parseIncomingCampaign(campaign);

      if (!parsed.ok) {
        return parsed;
      }

      const candidate = parsed.value;

      if (candidate.revision !== expectedRevision + 1) {
        return applicationFailure(
          createApplicationError(
            'VALIDATION_ERROR',
            'Incoming campaign revision is inconsistent.',
          ),
        );
      }

      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        async (): Promise<ApplicationResult<void>> => {
          const record = await this.database.campaigns.get(candidate.id);

          if (record === undefined) {
            return campaignNotFound(candidate.id);
          }

          const stored = parseStoredCampaign(record);

          if (!stored.ok) {
            return stored;
          }

          const current = stored.value;

          if (current.revision !== expectedRevision) {
            return applicationFailure(
              createApplicationError(
                'CONFLICT',
                'Campaign revision conflict.',
                {
                  campaignId: candidate.id,
                  expectedRevision,
                  actualRevision: current.revision,
                },
              ),
            );
          }

          if (
            candidate.createdAt !== current.createdAt ||
            candidate.updatedAt < current.updatedAt
          ) {
            return applicationFailure(
              createApplicationError(
                'VALIDATION_ERROR',
                'Campaign metadata cannot be changed inconsistently.',
              ),
            );
          }

          await this.database.campaigns.put(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'campaign.update'));
    }
  }
}
