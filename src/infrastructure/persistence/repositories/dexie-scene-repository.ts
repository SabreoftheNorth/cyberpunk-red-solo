import { missionSchema } from '../schemas/mission.schema';
import { compareScenes } from '@domain/narrative/scenes';
import type { SceneRepositoryPort } from '@application/ports/scene-repository.port';

import { createApplicationError } from '@application/shared/application-error';

import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import type { Scene, SceneId } from '@domain/narrative/scenes';

import { parseCampaignId, parseEntityId } from '@domain/shared';
import type { CampaignId } from '@domain/shared';

import { sceneSchema } from '../schemas/scene.schema';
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
    createApplicationError('NOT_FOUND', 'Scene was not found.'),
  );
}

function parseRecord(
  record: unknown,
  stored: boolean,
): ApplicationResult<Scene> {
  const parsed = sceneSchema.safeParse(record);

  if (!parsed.success) {
    return applicationFailure(
      createApplicationError(
        stored ? 'PERSISTENCE_ERROR' : 'VALIDATION_ERROR',
        stored ? 'Stored scene is invalid.' : 'Incoming scene is invalid.',
        { issueCount: parsed.error.issues.length },
      ),
    );
  }

  return applicationSuccess(parsed.data);
}

export class DexieSceneRepository implements SceneRepositoryPort {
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
          'Scene parent campaign is invalid.',
        ),
      );
    }

    return applicationSuccess(undefined);
  }

  private async requireMission(
    scene: Scene,
    stored: boolean,
  ): Promise<ApplicationResult<void>> {
    if (scene.missionId === undefined) {
      return applicationSuccess(undefined);
    }

    const record = await this.database.missions.get(scene.missionId);

    if (record === undefined) {
      return applicationFailure(
        createApplicationError(
          stored ? 'PERSISTENCE_ERROR' : 'NOT_FOUND',
          'Scene mission was not found.',
        ),
      );
    }

    const parsed = missionSchema.safeParse(record);

    if (!parsed.success || parsed.data.id !== scene.missionId) {
      return applicationFailure(
        createApplicationError(
          'PERSISTENCE_ERROR',
          'Scene mission is invalid.',
        ),
      );
    }

    if (parsed.data.campaignId !== scene.campaignId) {
      return applicationFailure(
        createApplicationError(
          stored ? 'PERSISTENCE_ERROR' : 'VALIDATION_ERROR',
          'Scene mission belongs to another campaign.',
        ),
      );
    }

    return applicationSuccess(undefined);
  }

  async create(scene: Scene): Promise<ApplicationResult<void>> {
    const parsed = parseRecord(scene, false);

    if (!parsed.ok) return parsed;

    const candidate = parsed.value;

    if (
      candidate.revision !== 1 ||
      candidate.status !== 'planned' ||
      candidate.createdAt !== candidate.updatedAt
    ) {
      return invalid('New scene metadata or status is invalid.');
    }

    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.scenes,
        this.database.missions,
        async () => {
          const parent = await this.requireCampaign(candidate.campaignId);

          if (!parent.ok) return parent;

          const mission = await this.requireMission(candidate, false);
          if (!mission.ok) return mission;

          await this.database.scenes.add(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'scene.create'));
    }
  }

  async getById(
    campaignId: CampaignId,
    sceneId: SceneId,
  ): Promise<ApplicationResult<Scene>> {
    const owner = parseCampaignId(campaignId);
    const identifier = parseEntityId(sceneId, 'scene');

    if (!owner.ok || !identifier.ok) {
      return invalid('Scene or campaign identifier is invalid.');
    }

    try {
      return await this.database.transaction(
        'r',
        this.database.campaigns,
        this.database.scenes,
        this.database.missions,
        async () => {
          const parent = await this.requireCampaign(owner.value);

          if (!parent.ok) return parent;

          const record = await this.database.scenes.get(identifier.value);

          if (record === undefined) return notFound();

          const parsed = parseRecord(record, true);

          if (!parsed.ok) return parsed;

          if (parsed.value.id !== identifier.value) {
            return applicationFailure(
              createApplicationError(
                'PERSISTENCE_ERROR',
                'Stored scene identifier is inconsistent.',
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
      return applicationFailure(toPersistenceError(error, 'scene.getById'));
    }
  }

  async listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly Scene[]>> {
    const owner = parseCampaignId(campaignId);

    if (!owner.ok) return invalid('Campaign identifier is invalid.');

    try {
      return await this.database.transaction(
        'r',
        this.database.campaigns,
        this.database.scenes,
        this.database.missions,
        async () => {
          const parent = await this.requireCampaign(owner.value);

          if (!parent.ok) return parent;

          const records = await this.database.scenes
            .where('campaignId')
            .equals(owner.value)
            .toArray();

          const scenes: Scene[] = [];

          for (const record of records) {
            const parsed = parseRecord(record, true);

            if (!parsed.ok) return parsed;

            if (parsed.value.campaignId !== owner.value) {
              return applicationFailure(
                createApplicationError(
                  'PERSISTENCE_ERROR',
                  'Scene ownership is inconsistent.',
                ),
              );
            }

            const mission = await this.requireMission(parsed.value, true);
            if (!mission.ok) return mission;

            scenes.push(parsed.value);
          }

          scenes.sort(compareScenes);

          return applicationSuccess(scenes);
        },
      );
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'scene.listByCampaign'),
      );
    }
  }

  async update(
    scene: Scene,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>> {
    if (
      !Number.isSafeInteger(expectedRevision) ||
      expectedRevision < 1 ||
      expectedRevision >= Number.MAX_SAFE_INTEGER
    ) {
      return invalid('Expected scene revision is invalid.');
    }

    const parsed = parseRecord(scene, false);

    if (!parsed.ok) return parsed;

    const candidate = parsed.value;

    if (candidate.revision !== expectedRevision + 1) {
      return invalid('Incoming scene revision is inconsistent.');
    }

    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.scenes,
        this.database.missions,
        async () => {
          const record = await this.database.scenes.get(candidate.id);

          if (record === undefined) return notFound();

          const stored = parseRecord(record, true);

          if (!stored.ok) return stored;

          const current = stored.value;

          if (
            current.id !== candidate.id ||
            current.campaignId !== candidate.campaignId
          ) {
            return invalid('Scene ownership cannot be reassigned.');
          }

          if (current.revision !== expectedRevision) {
            return applicationFailure(
              createApplicationError('CONFLICT', 'Scene revision conflict.', {
                sceneId: candidate.id,
                expectedRevision,
                actualRevision: current.revision,
              }),
            );
          }

          if (
            candidate.createdAt !== current.createdAt ||
            candidate.updatedAt < current.updatedAt
          ) {
            return invalid('Scene metadata cannot be changed inconsistently.');
          }

          const parent = await this.requireCampaign(candidate.campaignId);

          if (!parent.ok) return parent;

          const previousMission = await this.requireMission(current, true);
          if (!previousMission.ok) return previousMission;

          const mission = await this.requireMission(candidate, false);
          if (!mission.ok) return mission;

          await this.database.scenes.put(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'scene.update'));
    }
  }
}
