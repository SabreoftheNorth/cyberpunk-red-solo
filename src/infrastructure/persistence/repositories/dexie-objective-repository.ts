import { missionSchema } from '../schemas/mission.schema';
import { compareObjectives } from '@domain/narrative/objectives';
import type { ObjectiveRepositoryPort } from '@application/ports/objective-repository.port';

import { createApplicationError } from '@application/shared/application-error';

import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import type { Objective, ObjectiveId } from '@domain/narrative/objectives';

import { parseCampaignId, parseEntityId } from '@domain/shared';
import type { CampaignId } from '@domain/shared';

import { objectiveSchema } from '../schemas/objective.schema';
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
    createApplicationError('NOT_FOUND', 'Objective was not found.'),
  );
}

function parseRecord(
  record: unknown,
  stored: boolean,
): ApplicationResult<Objective> {
  const parsed = objectiveSchema.safeParse(record);

  if (!parsed.success) {
    return applicationFailure(
      createApplicationError(
        stored ? 'PERSISTENCE_ERROR' : 'VALIDATION_ERROR',
        stored
          ? 'Stored objective is invalid.'
          : 'Incoming objective is invalid.',
        { issueCount: parsed.error.issues.length },
      ),
    );
  }

  return applicationSuccess(parsed.data);
}

export class DexieObjectiveRepository implements ObjectiveRepositoryPort {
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
          'Objective parent campaign is invalid.',
        ),
      );
    }

    return applicationSuccess(undefined);
  }

  private async requireMission(
    objective: Objective,
    stored: boolean,
  ): Promise<ApplicationResult<void>> {
    const record = await this.database.missions.get(objective.missionId);

    if (record === undefined) {
      return applicationFailure(
        createApplicationError(
          stored ? 'PERSISTENCE_ERROR' : 'NOT_FOUND',
          'Objective mission was not found.',
        ),
      );
    }

    const parsed = missionSchema.safeParse(record);

    if (!parsed.success || parsed.data.id !== objective.missionId) {
      return applicationFailure(
        createApplicationError(
          'PERSISTENCE_ERROR',
          'Objective mission is invalid.',
        ),
      );
    }

    if (parsed.data.campaignId !== objective.campaignId) {
      return applicationFailure(
        createApplicationError(
          stored ? 'PERSISTENCE_ERROR' : 'VALIDATION_ERROR',
          'Objective mission belongs to another campaign.',
        ),
      );
    }

    return applicationSuccess(undefined);
  }

  async create(objective: Objective): Promise<ApplicationResult<void>> {
    const parsed = parseRecord(objective, false);

    if (!parsed.ok) return parsed;

    const candidate = parsed.value;

    if (
      candidate.revision !== 1 ||
      candidate.status !== 'pending' ||
      candidate.createdAt !== candidate.updatedAt
    ) {
      return invalid('New objective metadata or status is invalid.');
    }

    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.objectives,
        this.database.missions,
        async () => {
          const parent = await this.requireCampaign(candidate.campaignId);

          if (!parent.ok) return parent;

          const mission = await this.requireMission(candidate, false);
          if (!mission.ok) return mission;

          await this.database.objectives.add(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'objective.create'));
    }
  }

  async getById(
    campaignId: CampaignId,
    objectiveId: ObjectiveId,
  ): Promise<ApplicationResult<Objective>> {
    const owner = parseCampaignId(campaignId);
    const identifier = parseEntityId(objectiveId, 'objective');

    if (!owner.ok || !identifier.ok) {
      return invalid('Objective or campaign identifier is invalid.');
    }

    try {
      return await this.database.transaction(
        'r',
        this.database.campaigns,
        this.database.objectives,
        this.database.missions,
        async () => {
          const parent = await this.requireCampaign(owner.value);

          if (!parent.ok) return parent;

          const record = await this.database.objectives.get(identifier.value);

          if (record === undefined) return notFound();

          const parsed = parseRecord(record, true);

          if (!parsed.ok) return parsed;

          if (parsed.value.id !== identifier.value) {
            return applicationFailure(
              createApplicationError(
                'PERSISTENCE_ERROR',
                'Stored objective identifier is inconsistent.',
              ),
            );
          }

          if (parsed.value.campaignId !== owner.value) {
            return notFound();
          }

          const mission = await this.requireMission(parsed.value, true);
          if (!mission.ok) return mission;

          return parsed;
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'objective.getById'));
    }
  }

  async listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly Objective[]>> {
    const owner = parseCampaignId(campaignId);

    if (!owner.ok) return invalid('Campaign identifier is invalid.');

    try {
      return await this.database.transaction(
        'r',
        this.database.campaigns,
        this.database.objectives,
        this.database.missions,
        async () => {
          const parent = await this.requireCampaign(owner.value);

          if (!parent.ok) return parent;

          const records = await this.database.objectives
            .where('campaignId')
            .equals(owner.value)
            .toArray();

          const objectives: Objective[] = [];

          for (const record of records) {
            const parsed = parseRecord(record, true);

            if (!parsed.ok) return parsed;

            if (parsed.value.campaignId !== owner.value) {
              return applicationFailure(
                createApplicationError(
                  'PERSISTENCE_ERROR',
                  'Objective ownership is inconsistent.',
                ),
              );
            }

            const mission = await this.requireMission(parsed.value, true);
            if (!mission.ok) return mission;

            objectives.push(parsed.value);
          }

          objectives.sort(compareObjectives);

          return applicationSuccess(objectives);
        },
      );
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'objective.listByCampaign'),
      );
    }
  }

  async update(
    objective: Objective,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>> {
    if (
      !Number.isSafeInteger(expectedRevision) ||
      expectedRevision < 1 ||
      expectedRevision >= Number.MAX_SAFE_INTEGER
    ) {
      return invalid('Expected objective revision is invalid.');
    }

    const parsed = parseRecord(objective, false);

    if (!parsed.ok) return parsed;

    const candidate = parsed.value;

    if (candidate.revision !== expectedRevision + 1) {
      return invalid('Incoming objective revision is inconsistent.');
    }

    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.objectives,
        this.database.missions,
        async () => {
          const record = await this.database.objectives.get(candidate.id);

          if (record === undefined) return notFound();

          const stored = parseRecord(record, true);

          if (!stored.ok) return stored;

          const current = stored.value;

          if (
            current.id !== candidate.id ||
            current.campaignId !== candidate.campaignId ||
            current.missionId !== candidate.missionId
          ) {
            return invalid('Objective ownership cannot be reassigned.');
          }

          if (current.revision !== expectedRevision) {
            return applicationFailure(
              createApplicationError(
                'CONFLICT',
                'Objective revision conflict.',
                {
                  objectiveId: candidate.id,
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
            return invalid(
              'Objective metadata cannot be changed inconsistently.',
            );
          }

          const parent = await this.requireCampaign(candidate.campaignId);

          if (!parent.ok) return parent;

          const previousMission = await this.requireMission(current, true);
          if (!previousMission.ok) return previousMission;

          const mission = await this.requireMission(candidate, false);
          if (!mission.ok) return mission;

          await this.database.objectives.put(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'objective.update'));
    }
  }
}
