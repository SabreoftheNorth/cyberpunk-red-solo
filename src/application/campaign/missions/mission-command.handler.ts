import {
  createMission,
  updateMission,
  transitionMission,
} from '@domain/narrative/missions';

import type { Mission, MissionDetails } from '@domain/narrative/missions';

import {
  applicationFailure,
  applicationSuccess,
  fromDomainResult,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { withCampaignContext } from '@application/shared/execution-context';

import type { ExecutionContext } from '@application/shared/execution-context';

import type { MissionCommand } from '@application/commands/mission.commands';

import type { CommandHandler } from '@application/commands/command';

import type {
  MissionApplicationEvent,
  MissionCreatedPayload,
  MissionUpdatedPayload,
  MissionStatusChangedPayload,
} from '@application/events/mission-events';

import type { MissionDependencies } from './mission-dependencies';

const EDITABLE_FIELDS = [
  'title',
  'description',
  'position',
  'notes',
  'chapterId',
  'category',
  'origin',
  'outcome',
] as const satisfies readonly (keyof MissionDetails)[];

export class MissionCommandHandler implements CommandHandler<
  MissionCommand,
  Mission
> {
  constructor(private readonly dependencies: MissionDependencies) {}

  async execute(
    command: MissionCommand,
    context: ExecutionContext,
  ): Promise<ApplicationResult<Mission>> {
    const deps = this.dependencies;

    if (
      command.type !== 'mission.create' &&
      command.type !== 'mission.update' &&
      command.type !== 'mission.transition'
    ) {
      return applicationFailure(
        createApplicationError('VALIDATION_ERROR', 'Unknown mission command.'),
      );
    }

    if (command.type !== 'mission.create') {
      const revision = command.payload.expectedRevision;

      if (
        !Number.isSafeInteger(revision) ||
        revision < 1 ||
        revision >= Number.MAX_SAFE_INTEGER
      ) {
        return applicationFailure(
          createApplicationError(
            'VALIDATION_ERROR',
            'Expected mission revision is invalid.',
          ),
        );
      }
    }

    return deps.transaction.run(async () => {
      const parent = await deps.campaigns.getById(command.payload.campaignId);

      if (!parent.ok) return parent;

      if (parent.value.status === 'archived') {
        return applicationFailure(
          createApplicationError(
            'CONFLICT',
            'Archived campaigns cannot be modified.',
          ),
        );
      }

      const campaignContext = withCampaignContext(context, parent.value.id);

      if (command.type === 'mission.create') {
        const created = fromDomainResult(
          createMission(
            deps.ids.generate('mission'),
            parent.value.id,
            command.payload.input,
            deps.clock.now(),
          ),
        );

        if (!created.ok) return created;

        const mission = created.value;

        const payload: MissionCreatedPayload = {
          missionId: mission.id,
          title: mission.title,
          position: mission.position,
          chapterId: mission.chapterId ?? null,
          category: mission.category,
          origin: mission.origin,
          status: mission.status,
          revision: mission.revision,
        };

        const event = deps.eventFactory.create(
          'mission.created',
          payload,
          campaignContext,
        );

        if (!event.ok) return event;

        const saved = await deps.missions.create(mission);

        if (!saved.ok) return saved;

        const appended = await deps.campaignEvents.append(event.value);

        if (!appended.ok) return appended;

        return applicationSuccess(mission);
      }

      const { missionId, expectedRevision } = command.payload;

      const stored = await deps.missions.getById(parent.value.id, missionId);

      if (!stored.ok) return stored;

      const previous = stored.value;

      if (previous.revision !== expectedRevision) {
        return applicationFailure(
          createApplicationError('CONFLICT', 'Mission revision conflict.', {
            missionId,
            expectedRevision,
            actualRevision: previous.revision,
          }),
        );
      }

      const updated = fromDomainResult(
        command.type === 'mission.update'
          ? updateMission(previous, command.payload.changes, deps.clock.now())
          : transitionMission(
              previous,
              command.payload.status,
              deps.clock.now(),
            ),
      );

      if (!updated.ok) return updated;

      const mission = updated.value;

      let event: ApplicationResult<MissionApplicationEvent>;

      if (command.type === 'mission.update') {
        const payload: MissionUpdatedPayload = {
          missionId: mission.id,
          previousRevision: previous.revision,
          revision: mission.revision,
          changedFields: EDITABLE_FIELDS.filter(
            (field) => previous[field] !== mission[field],
          ),
        };

        event = deps.eventFactory.create(
          'mission.updated',
          payload,
          campaignContext,
        );
      } else {
        const payload: MissionStatusChangedPayload = {
          missionId: mission.id,
          previousStatus: previous.status,
          status: mission.status,
          previousRevision: previous.revision,
          revision: mission.revision,
        };

        event = deps.eventFactory.create(
          'mission.status-changed',
          payload,
          campaignContext,
        );
      }

      if (!event.ok) return event;

      const saved = await deps.missions.update(mission, expectedRevision);

      if (!saved.ok) return saved;

      const appended = await deps.campaignEvents.append(event.value);

      if (!appended.ok) return appended;

      return applicationSuccess(mission);
    });
  }
}
