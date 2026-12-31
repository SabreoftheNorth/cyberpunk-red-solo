import { sceneSchema } from '../schemas/scene.schema';
import { transitionSession } from '@domain/narrative/sessions';
import { missionSchema } from '../schemas/mission.schema';
import { compareSessions } from '@domain/narrative/sessions';
import type { SessionRepositoryPort } from '@application/ports/session-repository.port';

import { createApplicationError } from '@application/shared/application-error';

import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import type { Session, SessionId } from '@domain/narrative/sessions';

import { parseCampaignId, parseEntityId } from '@domain/shared';
import type { CampaignId } from '@domain/shared';

import { sessionSchema } from '../schemas/session.schema';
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
    createApplicationError('NOT_FOUND', 'Session was not found.'),
  );
}

function parseRecord(
  record: unknown,
  stored: boolean,
): ApplicationResult<Session> {
  const parsed = sessionSchema.safeParse(record);

  if (!parsed.success) {
    return applicationFailure(
      createApplicationError(
        stored ? 'PERSISTENCE_ERROR' : 'VALIDATION_ERROR',
        stored ? 'Stored session is invalid.' : 'Incoming session is invalid.',
        { issueCount: parsed.error.issues.length },
      ),
    );
  }

  return applicationSuccess(parsed.data);
}

export class DexieSessionRepository implements SessionRepositoryPort {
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
          'Session parent campaign is invalid.',
        ),
      );
    }

    return applicationSuccess(undefined);
  }

  private async requireMission(
    session: Session,
    stored: boolean,
  ): Promise<ApplicationResult<void>> {
    for (const id of session.missionIds) {
      const record = await this.database.missions.get(id);
      if (record === undefined)
        return applicationFailure(
          createApplicationError(
            stored ? 'PERSISTENCE_ERROR' : 'NOT_FOUND',
            'Associated mission missing.',
          ),
        );
      const parsed = missionSchema.safeParse(record);
      if (!parsed.success || parsed.data.id !== id)
        return applicationFailure(
          createApplicationError(
            'PERSISTENCE_ERROR',
            'Invalid associated mission.',
          ),
        );
      if (parsed.data.campaignId !== session.campaignId)
        return applicationFailure(
          createApplicationError(
            stored ? 'PERSISTENCE_ERROR' : 'VALIDATION_ERROR',
            'Associated mission belongs to another campaign.',
          ),
        );
    }
    for (const id of session.sceneIds) {
      const record = await this.database.scenes.get(id);
      if (record === undefined)
        return applicationFailure(
          createApplicationError(
            stored ? 'PERSISTENCE_ERROR' : 'NOT_FOUND',
            'Associated scene missing.',
          ),
        );
      const parsed = sceneSchema.safeParse(record);
      if (!parsed.success || parsed.data.id !== id)
        return applicationFailure(
          createApplicationError(
            'PERSISTENCE_ERROR',
            'Invalid associated scene.',
          ),
        );
      if (parsed.data.campaignId !== session.campaignId)
        return applicationFailure(
          createApplicationError(
            stored ? 'PERSISTENCE_ERROR' : 'VALIDATION_ERROR',
            'Associated scene belongs to another campaign.',
          ),
        );
    }
    return applicationSuccess(undefined);
  }
  private async requireAvailable(
    session: Session,
  ): Promise<ApplicationResult<void>> {
    const sameNumber = await this.database.sessions
      .where('[campaignId+number]')
      .equals([session.campaignId, session.number])
      .first();
    if (sameNumber && sameNumber.id !== session.id)
      return applicationFailure(
        createApplicationError('CONFLICT', 'Session number already exists.'),
      );
    if (session.status === 'in-progress') {
      const active = await this.database.sessions
        .where('[campaignId+status]')
        .equals([session.campaignId, 'in-progress'])
        .toArray();
      if (active.some((other) => other.id !== session.id))
        return applicationFailure(
          createApplicationError('CONFLICT', 'Another session is in progress.'),
        );
    }
    return applicationSuccess(undefined);
  }

  async create(session: Session): Promise<ApplicationResult<void>> {
    const parsed = parseRecord(session, false);

    if (!parsed.ok) return parsed;

    const candidate = parsed.value;

    if (
      candidate.revision !== 1 ||
      candidate.status !== 'planned' ||
      candidate.createdAt !== candidate.updatedAt
    ) {
      return invalid('New session metadata or status is invalid.');
    }

    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.sessions,
        this.database.missions,
        this.database.scenes,
        async () => {
          const parent = await this.requireCampaign(candidate.campaignId);

          if (!parent.ok) return parent;

          const mission = await this.requireMission(candidate, false);
          if (!mission.ok) return mission;

          const available = await this.requireAvailable(candidate);
          if (!available.ok) return available;
          await this.database.sessions.add(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'session.create'));
    }
  }

  async getById(
    campaignId: CampaignId,
    sessionId: SessionId,
  ): Promise<ApplicationResult<Session>> {
    const owner = parseCampaignId(campaignId);
    const identifier = parseEntityId(sessionId, 'session');

    if (!owner.ok || !identifier.ok) {
      return invalid('Session or campaign identifier is invalid.');
    }

    try {
      return await this.database.transaction(
        'r',
        this.database.campaigns,
        this.database.sessions,
        this.database.missions,
        this.database.scenes,
        async () => {
          const parent = await this.requireCampaign(owner.value);

          if (!parent.ok) return parent;

          const record = await this.database.sessions.get(identifier.value);

          if (record === undefined) return notFound();

          const parsed = parseRecord(record, true);

          if (!parsed.ok) return parsed;

          if (parsed.value.id !== identifier.value) {
            return applicationFailure(
              createApplicationError(
                'PERSISTENCE_ERROR',
                'Stored session identifier is inconsistent.',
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
      return applicationFailure(toPersistenceError(error, 'session.getById'));
    }
  }

  async listByCampaign(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<readonly Session[]>> {
    const owner = parseCampaignId(campaignId);

    if (!owner.ok) return invalid('Campaign identifier is invalid.');

    try {
      return await this.database.transaction(
        'r',
        this.database.campaigns,
        this.database.sessions,
        this.database.missions,
        this.database.scenes,
        async () => {
          const parent = await this.requireCampaign(owner.value);

          if (!parent.ok) return parent;

          const records = await this.database.sessions
            .where('campaignId')
            .equals(owner.value)
            .toArray();

          const sessions: Session[] = [];

          for (const record of records) {
            const parsed = parseRecord(record, true);

            if (!parsed.ok) return parsed;

            if (parsed.value.campaignId !== owner.value) {
              return applicationFailure(
                createApplicationError(
                  'PERSISTENCE_ERROR',
                  'Session ownership is inconsistent.',
                ),
              );
            }

            const mission = await this.requireMission(parsed.value, true);
            if (!mission.ok) return mission;

            sessions.push(parsed.value);
          }

          if (
            sessions.filter((session) => session.status === 'in-progress')
              .length > 1
          )
            return applicationFailure(
              createApplicationError(
                'PERSISTENCE_ERROR',
                'Multiple active sessions.',
              ),
            );
          sessions.sort(compareSessions);

          return applicationSuccess(sessions);
        },
      );
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'session.listByCampaign'),
      );
    }
  }

  async update(
    session: Session,
    expectedRevision: number,
  ): Promise<ApplicationResult<void>> {
    if (
      !Number.isSafeInteger(expectedRevision) ||
      expectedRevision < 1 ||
      expectedRevision >= Number.MAX_SAFE_INTEGER
    ) {
      return invalid('Expected session revision is invalid.');
    }

    const parsed = parseRecord(session, false);

    if (!parsed.ok) return parsed;

    const candidate = parsed.value;

    if (candidate.revision !== expectedRevision + 1) {
      return invalid('Incoming session revision is inconsistent.');
    }

    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.sessions,
        this.database.missions,
        this.database.scenes,
        async () => {
          const record = await this.database.sessions.get(candidate.id);

          if (record === undefined) return notFound();

          const stored = parseRecord(record, true);

          if (!stored.ok) return stored;

          const current = stored.value;

          if (
            current.id !== candidate.id ||
            current.campaignId !== candidate.campaignId
          ) {
            return invalid('Session ownership cannot be reassigned.');
          }

          if (current.revision !== expectedRevision) {
            return applicationFailure(
              createApplicationError('CONFLICT', 'Session revision conflict.', {
                sessionId: candidate.id,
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
              'Session metadata cannot be changed inconsistently.',
            );
          }

          const parent = await this.requireCampaign(candidate.campaignId);

          if (!parent.ok) return parent;

          if (current.status === candidate.status) {
            if (
              current.startedAt !== candidate.startedAt ||
              current.endedAt !== candidate.endedAt
            )
              return invalid('Lifecycle timestamps cannot be edited.');
          } else {
            const transition = transitionSession(
              current,
              candidate.status,
              candidate.updatedAt,
            );
            if (
              !transition.ok ||
              transition.value.startedAt !== candidate.startedAt ||
              transition.value.endedAt !== candidate.endedAt
            )
              return invalid('Invalid lifecycle transition.');
          }
          const previousMission = await this.requireMission(current, true);
          if (!previousMission.ok) return previousMission;

          const mission = await this.requireMission(candidate, false);
          if (!mission.ok) return mission;

          const available = await this.requireAvailable(candidate);
          if (!available.ok) return available;
          await this.database.sessions.put(structuredClone(candidate));

          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'session.update'));
    }
  }
}
