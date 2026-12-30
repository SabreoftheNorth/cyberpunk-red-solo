import { compareChapters } from '@domain/narrative/chapters';
import type { ChapterRepositoryPort } from '@application/ports/chapter-repository.port';

import { createApplicationError } from '@application/shared/application-error';

import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import type { Chapter, ChapterId } from '@domain/narrative/chapters';

import { parseCampaignId, parseEntityId } from '@domain/shared';
import type { CampaignId } from '@domain/shared';

import { chapterSchema } from '../schemas/chapter.schema';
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
    createApplicationError('NOT_FOUND', 'Chapter was not found.'),
  );
}

function parseRecord(
  record: unknown,
  stored: boolean,
): ApplicationResult<Chapter> {
  const parsed = chapterSchema.safeParse(record);

  if (!parsed.success) {
    return applicationFailure(
      createApplicationError(
        stored ? 'PERSISTENCE_ERROR' : 'VALIDATION_ERROR',
        stored ? 'Stored chapter is invalid.' : 'Incoming chapter is invalid.',
        { issueCount: parsed.error.issues.length },
      ),
    );
  }

  return applicationSuccess(parsed.data);
}

export class DexieChapterRepository implements ChapterRepositoryPort {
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
          'Chapter parent campaign is invalid.',
        ),
      );
    }

    return applicationSuccess(undefined);
  }

  async create(chapter: Chapter): Promise<ApplicationResult<void>> {
    const parsed = parseRecord(chapter, false);

    if (!parsed.ok) return parsed;

    const candidate = parsed.value;

    if (
      candidate.revision !== 1 ||
      candidate.status !== 'planned' ||
      candidate.createdAt !== candidate.updatedAt
    ) {
      return invalid('New chapter metadata or status is invalid.');
    }

    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.chapters,
        async () => {
          const parent = await this.requireCampaign(candidate.campaignId);

          if (!parent.ok) return parent;

          await this.database.chapters.add(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'chapter.create'));
    }
  }

  async getById(
    campaignId: CampaignId,
    chapterId: ChapterId,
  ): Promise<ApplicationResult<Chapter>> {
    const owner = parseCampaignId(campaignId);
    const identifier = parseEntityId(chapterId, 'chapter');

    if (!owner.ok || !identifier.ok) {
      return invalid('Chapter or campaign identifier is invalid.');
    }

    try {
      return await this.database.transaction(
        'r',
        this.database.campaigns,
        this.database.chapters,
        async () => {
          const parent = await this.requireCampaign(owner.value);

          if (!parent.ok) return parent;

          const record = await this.database.chapters.get(identifier.value);

          if (record === undefined) return notFound();

          const parsed = parseRecord(record, true);

          if (!parsed.ok) return parsed;

          if (parsed.value.id !== identifier.value) {
            return applicationFailure(
              createApplicationError(
                'PERSISTENCE_ERROR',
                'Stored chapter identifier is inconsistent.',
              ),
            );
          }

          if (parsed.value.campaignId !== owner.value) {
            return notFound();
          }

          return parsed;
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'chapter.getById'));
    }
  }

  async listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly Chapter[]>> {
    const owner = parseCampaignId(campaignId);

    if (!owner.ok) return invalid('Campaign identifier is invalid.');

    try {
      return await this.database.transaction(
        'r',
        this.database.campaigns,
        this.database.chapters,
        async () => {
          const parent = await this.requireCampaign(owner.value);

          if (!parent.ok) return parent;

          const records = await this.database.chapters
            .where('campaignId')
            .equals(owner.value)
            .toArray();

          const chapters: Chapter[] = [];

          for (const record of records) {
            const parsed = parseRecord(record, true);

            if (!parsed.ok) return parsed;

            if (parsed.value.campaignId !== owner.value) {
              return applicationFailure(
                createApplicationError(
                  'PERSISTENCE_ERROR',
                  'Chapter ownership is inconsistent.',
                ),
              );
            }

            chapters.push(parsed.value);
          }

          chapters.sort(compareChapters);

          return applicationSuccess(chapters);
        },
      );
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'chapter.listByCampaign'),
      );
    }
  }

  async update(
    chapter: Chapter,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>> {
    if (
      !Number.isSafeInteger(expectedRevision) ||
      expectedRevision < 1 ||
      expectedRevision >= Number.MAX_SAFE_INTEGER
    ) {
      return invalid('Expected chapter revision is invalid.');
    }

    const parsed = parseRecord(chapter, false);

    if (!parsed.ok) return parsed;

    const candidate = parsed.value;

    if (candidate.revision !== expectedRevision + 1) {
      return invalid('Incoming chapter revision is inconsistent.');
    }

    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.chapters,
        async () => {
          const record = await this.database.chapters.get(candidate.id);

          if (record === undefined) return notFound();

          const stored = parseRecord(record, true);

          if (!stored.ok) return stored;

          const current = stored.value;

          if (
            current.id !== candidate.id ||
            current.campaignId !== candidate.campaignId
          ) {
            return invalid('Chapter ownership cannot be reassigned.');
          }

          if (current.revision !== expectedRevision) {
            return applicationFailure(
              createApplicationError('CONFLICT', 'Chapter revision conflict.', {
                chapterId: candidate.id,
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
              'Chapter metadata cannot be changed inconsistently.',
            );
          }

          const parent = await this.requireCampaign(candidate.campaignId);

          if (!parent.ok) return parent;

          await this.database.chapters.put(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'chapter.update'));
    }
  }
}
