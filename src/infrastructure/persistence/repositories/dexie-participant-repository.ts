import type { ParticipantRepositoryPort } from '@application/ports/participant-repository.port';

import { createApplicationError } from '@application/shared/application-error';

import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import type {
  CampaignParticipant,
  ParticipantId,
} from '@domain/campaign/participants';

import { parseCampaignId, parseEntityId } from '@domain/shared';
import type { CampaignId } from '@domain/shared';

import { participantSchema } from '../schemas/participant.schema';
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
    createApplicationError('NOT_FOUND', 'Participant was not found.'),
  );
}

function parseRecord(
  record: unknown,
  stored: boolean,
): ApplicationResult<CampaignParticipant> {
  const parsed = participantSchema.safeParse(record);

  if (!parsed.success) {
    return applicationFailure(
      createApplicationError(
        stored ? 'PERSISTENCE_ERROR' : 'VALIDATION_ERROR',
        stored
          ? 'Stored participant is invalid.'
          : 'Incoming participant is invalid.',
        { issueCount: parsed.error.issues.length },
      ),
    );
  }

  return applicationSuccess(parsed.data);
}

export class DexieParticipantRepository implements ParticipantRepositoryPort {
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
          'Participant parent campaign is invalid.',
        ),
      );
    }

    return applicationSuccess(undefined);
  }

  async create(
    participant: CampaignParticipant,
  ): Promise<ApplicationResult<void>> {
    const parsed = parseRecord(participant, false);

    if (!parsed.ok) return parsed;

    const candidate = parsed.value;

    if (
      candidate.revision !== 1 ||
      candidate.status !== 'active' ||
      candidate.createdAt !== candidate.updatedAt
    ) {
      return invalid('New participant metadata or status is invalid.');
    }

    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.participants,
        async () => {
          const parent = await this.requireCampaign(candidate.campaignId);

          if (!parent.ok) return parent;

          await this.database.participants.add(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'participant.create'),
      );
    }
  }

  async getById(
    campaignId: CampaignId,
    participantId: ParticipantId,
  ): Promise<ApplicationResult<CampaignParticipant>> {
    const owner = parseCampaignId(campaignId);
    const identifier = parseEntityId(participantId, 'participant');

    if (!owner.ok || !identifier.ok) {
      return invalid('Participant or campaign identifier is invalid.');
    }

    try {
      return await this.database.transaction(
        'r',
        this.database.campaigns,
        this.database.participants,
        async () => {
          const parent = await this.requireCampaign(owner.value);

          if (!parent.ok) return parent;

          const record = await this.database.participants.get(identifier.value);

          if (record === undefined) return notFound();

          const parsed = parseRecord(record, true);

          if (!parsed.ok) return parsed;

          if (parsed.value.id !== identifier.value) {
            return applicationFailure(
              createApplicationError(
                'PERSISTENCE_ERROR',
                'Stored participant identifier is inconsistent.',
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
      return applicationFailure(
        toPersistenceError(error, 'participant.getById'),
      );
    }
  }

  async listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly CampaignParticipant[]>> {
    const owner = parseCampaignId(campaignId);

    if (!owner.ok) return invalid('Campaign identifier is invalid.');

    try {
      return await this.database.transaction(
        'r',
        this.database.campaigns,
        this.database.participants,
        async () => {
          const parent = await this.requireCampaign(owner.value);

          if (!parent.ok) return parent;

          const records = await this.database.participants
            .where('campaignId')
            .equals(owner.value)
            .toArray();

          const participants: CampaignParticipant[] = [];

          for (const record of records) {
            const parsed = parseRecord(record, true);

            if (!parsed.ok) return parsed;

            if (parsed.value.campaignId !== owner.value) {
              return applicationFailure(
                createApplicationError(
                  'PERSISTENCE_ERROR',
                  'Participant ownership is inconsistent.',
                ),
              );
            }

            participants.push(parsed.value);
          }

          participants.sort((first, second) => {
            if (first.createdAt < second.createdAt) return -1;
            if (first.createdAt > second.createdAt) return 1;
            if (first.id < second.id) return -1;
            if (first.id > second.id) return 1;
            return 0;
          });

          return applicationSuccess(participants);
        },
      );
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'participant.listByCampaign'),
      );
    }
  }

  async update(
    participant: CampaignParticipant,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>> {
    if (
      !Number.isSafeInteger(expectedRevision) ||
      expectedRevision < 1 ||
      expectedRevision >= Number.MAX_SAFE_INTEGER
    ) {
      return invalid('Expected participant revision is invalid.');
    }

    const parsed = parseRecord(participant, false);

    if (!parsed.ok) return parsed;

    const candidate = parsed.value;

    if (candidate.revision !== expectedRevision + 1) {
      return invalid('Incoming participant revision is inconsistent.');
    }

    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.participants,
        async () => {
          const record = await this.database.participants.get(candidate.id);

          if (record === undefined) return notFound();

          const stored = parseRecord(record, true);

          if (!stored.ok) return stored;

          const current = stored.value;

          if (
            current.id !== candidate.id ||
            current.campaignId !== candidate.campaignId
          ) {
            return invalid('Participant ownership cannot be reassigned.');
          }

          if (current.revision !== expectedRevision) {
            return applicationFailure(
              createApplicationError(
                'CONFLICT',
                'Participant revision conflict.',
                {
                  participantId: candidate.id,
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
              'Participant metadata cannot be changed inconsistently.',
            );
          }

          const parent = await this.requireCampaign(candidate.campaignId);

          if (!parent.ok) return parent;

          await this.database.participants.put(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'participant.update'),
      );
    }
  }
}
