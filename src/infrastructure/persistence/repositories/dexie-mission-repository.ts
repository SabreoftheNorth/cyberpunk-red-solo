import { chapterSchema } from '../schemas/chapter.schema';
import { compareMissions } from '@domain/narrative/missions';
import type { MissionRepositoryPort } from '@application/ports/mission-repository.port';

import { createApplicationError } from '@application/shared/application-error';

import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import type { Mission, MissionId } from '@domain/narrative/missions';

import { parseCampaignId, parseEntityId } from '@domain/shared';
import type { CampaignId } from '@domain/shared';

import { missionSchema } from '../schemas/mission.schema';
import { campaignSchema } from '../schemas/campaign.schema';
import { toPersistenceError } from '../database/persistence-error';

import type { SoloDatabase } from '../database/solo-database';

function invalid(message: string): ApplicationResult<never> {
  return applicationFailure(
    createApplicationError('VALIDATION_ERROR', message),
  );
}

function notFound(): ApplicationResult<never> {
  return applicationFailure(
    createApplicationError('NOT_FOUND', 'Mission was not found.'),
  );
}

function parseRecord(
  record: unknown,
  stored: boolean,
): ApplicationResult<Mission> {
  const parsed = missionSchema.safeParse(record);

  if (!parsed.success) {
    return applicationFailure(
      createApplicationError(
        stored ? 'PERSISTENCE_ERROR' : 'VALIDATION_ERROR',
        stored ? 'Stored mission is invalid.' : 'Incoming mission is invalid.',
        { issueCount: parsed.error.issues.length },
      ),
    );
  }

  return applicationSuccess(parsed.data);
}

export class DexieMissionRepository implements MissionRepositoryPort {
  constructor(private readonly database: SoloDatabase) {}

  private async requireCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<void>> {
    const record = await this.database.campaigns.get(campaignId);

    if (record === undefined) {
      return applicationFailure(
        createApplicationError('NOT_FOUND', 'Campaign was not found.', {
          campaignId,
        }),
      );
    }

    const parsed = campaignSchema.safeParse(record);

    if (!parsed.success || parsed.data.id !== campaignId) {
      return applicationFailure(
        createApplicationError(
          'PERSISTENCE_ERROR',
          'Mission parent campaign is invalid.',
        ),
      );
    }

    return applicationSuccess(undefined);
  }

  private async requireChapter(
    mission: Mission,
    stored: boolean,
  ): Promise<ApplicationResult<void>> {
    if (mission.chapterId === undefined) {
      return applicationSuccess(undefined);
    }

    const record = await this.database.chapters.get(mission.chapterId);

    if (record === undefined) {
      return applicationFailure(
        createApplicationError(
          stored ? 'PERSISTENCE_ERROR' : 'NOT_FOUND',
          'Mission chapter was not found.',
        ),
      );
    }

    const parsed = chapterSchema.safeParse(record);

    if (!parsed.success || parsed.data.id !== mission.chapterId) {
      return applicationFailure(
        createApplicationError(
          'PERSISTENCE_ERROR',
          'Mission chapter is invalid.',
        ),
      );
    }

    if (parsed.data.campaignId !== mission.campaignId) {
      return applicationFailure(
        createApplicationError(
          stored ? 'PERSISTENCE_ERROR' : 'VALIDATION_ERROR',
          'Mission chapter belongs to another campaign.',
        ),
      );
    }

    return applicationSuccess(undefined);
  }

  async create(mission: Mission): Promise<ApplicationResult<void>> {
    const parsed = parseRecord(mission, false);

    if (!parsed.ok) return parsed;

    const candidate = parsed.value;

    if (
      candidate.revision !== 1 ||
      candidate.status !== 'planned' ||
      candidate.createdAt !== candidate.updatedAt
    ) {
      return invalid('New mission metadata or status is invalid.');
    }

    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.missions,
        this.database.chapters,
        async () => {
          const parent = await this.requireCampaign(candidate.campaignId);

          if (!parent.ok) return parent;

          const chapter = await this.requireChapter(candidate, false);
          if (!chapter.ok) return chapter;

          await this.database.missions.add(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'mission.create'));
    }
  }

  async getById(
    campaignId: CampaignId,
    missionId: MissionId,
  ): Promise<ApplicationResult<Mission>> {
    const owner = parseCampaignId(campaignId);
    const identifier = parseEntityId(missionId, 'mission');

    if (!owner.ok || !identifier.ok) {
      return invalid('Mission or campaign identifier is invalid.');
    }

    try {
      return await this.database.transaction(
        'r',
        this.database.campaigns,
        this.database.missions,
        this.database.chapters,
        async () => {
          const parent = await this.requireCampaign(owner.value);

          if (!parent.ok) return parent;

          const record = await this.database.missions.get(identifier.value);

          if (record === undefined) return notFound();

          const parsed = parseRecord(record, true);

          if (!parsed.ok) return parsed;

          if (parsed.value.id !== identifier.value) {
            return applicationFailure(
              createApplicationError(
                'PERSISTENCE_ERROR',
                'Stored mission identifier is inconsistent.',
              ),
            );
          }

          if (parsed.value.campaignId !== owner.value) {
            return notFound();
          }

          const chapter = await this.requireChapter(parsed.value, true);
          if (!chapter.ok) return chapter;

          return parsed;
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'mission.getById'));
    }
  }

  async listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly Mission[]>> {
    const owner = parseCampaignId(campaignId);

    if (!owner.ok) return invalid('Campaign identifier is invalid.');

    try {
      return await this.database.transaction(
        'r',
        this.database.campaigns,
        this.database.missions,
        this.database.chapters,
        async () => {
          const parent = await this.requireCampaign(owner.value);

          if (!parent.ok) return parent;

          const records = await this.database.missions
            .where('campaignId')
            .equals(owner.value)
            .toArray();

          const missions: Mission[] = [];

          for (const record of records) {
            const parsed = parseRecord(record, true);

            if (!parsed.ok) return parsed;

            if (parsed.value.campaignId !== owner.value) {
              return applicationFailure(
                createApplicationError(
                  'PERSISTENCE_ERROR',
                  'Mission ownership is inconsistent.',
                ),
              );
            }

            const chapter = await this.requireChapter(parsed.value, true);
            if (!chapter.ok) return chapter;

            missions.push(parsed.value);
          }

          missions.sort(compareMissions);

          return applicationSuccess(missions);
        },
      );
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'mission.listByCampaign'),
      );
    }
  }

  async update(
    mission: Mission,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>> {
    if (
      !Number.isSafeInteger(expectedRevision) ||
      expectedRevision < 1 ||
      expectedRevision >= Number.MAX_SAFE_INTEGER
    ) {
      return invalid('Expected mission revision is invalid.');
    }

    const parsed = parseRecord(mission, false);

    if (!parsed.ok) return parsed;

    const candidate = parsed.value;

    if (candidate.revision !== expectedRevision + 1) {
      return invalid('Incoming mission revision is inconsistent.');
    }

    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.missions,
        this.database.chapters,
        async () => {
          const record = await this.database.missions.get(candidate.id);

          if (record === undefined) return notFound();

          const stored = parseRecord(record, true);

          if (!stored.ok) return stored;

          const current = stored.value;

          if (
            current.id !== candidate.id ||
            current.campaignId !== candidate.campaignId
          ) {
            return invalid('Mission ownership cannot be reassigned.');
          }

          if (current.revision !== expectedRevision) {
            return applicationFailure(
              createApplicationError('CONFLICT', 'Mission revision conflict.', {
                missionId: candidate.id,
                expectedRevision,
                actualRevision: current.revision,
              }),
            );
          }

          if (
            candidate.createdAt !== current.createdAt ||
            candidate.updatedAt < current.updatedAt
          ) {
            return invalid(
              'Mission metadata cannot be changed inconsistently.',
            );
          }

          const parent = await this.requireCampaign(candidate.campaignId);

          if (!parent.ok) return parent;

          const previousChapter = await this.requireChapter(current, true);
          if (!previousChapter.ok) return previousChapter;

          const chapter = await this.requireChapter(candidate, false);
          if (!chapter.ok) return chapter;

          await this.database.missions.put(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'mission.update'));
    }
  }
}
