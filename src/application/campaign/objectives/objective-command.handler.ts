import {
  createObjective,
  updateObjective,
  transitionObjective,
} from '@domain/narrative/objectives';

import type { Objective, ObjectiveDetails } from '@domain/narrative/objectives';

import {
  applicationFailure,
  applicationSuccess,
  fromDomainResult,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { withCampaignContext } from '@application/shared/execution-context';

import type { ExecutionContext } from '@application/shared/execution-context';

import type { ObjectiveCommand } from '@application/commands/objective.commands';

import type { CommandHandler } from '@application/commands/command';

import type {
  ObjectiveApplicationEvent,
  ObjectiveCreatedPayload,
  ObjectiveUpdatedPayload,
  ObjectiveStatusChangedPayload,
} from '@application/events/objective-events';

import type { ObjectiveDependencies } from './objective-dependencies';

const EDITABLE_FIELDS = [
  'title',
  'description',
  'position',
  'required',
  'outcome',
] as const satisfies readonly (keyof ObjectiveDetails)[];

export class ObjectiveCommandHandler implements CommandHandler<
  ObjectiveCommand,
  Objective
> {
  constructor(private readonly dependencies: ObjectiveDependencies) {}

  async execute(
    command: ObjectiveCommand,
    context: ExecutionContext,
  ): Promise<ApplicationResult<Objective>> {
    const deps = this.dependencies;

    if (
      command.type !== 'objective.create' &&
      command.type !== 'objective.update' &&
      command.type !== 'objective.transition'
    ) {
      return applicationFailure(
        createApplicationError(
          'VALIDATION_ERROR',
          'Unknown objective command.',
        ),
      );
    }

    if (command.type !== 'objective.create') {
      const revision = command.payload.expectedRevision;

      if (
        !Number.isSafeInteger(revision) ||
        revision < 1 ||
        revision >= Number.MAX_SAFE_INTEGER
      ) {
        return applicationFailure(
          createApplicationError(
            'VALIDATION_ERROR',
            'Expected objective revision is invalid.',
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

      if (command.type === 'objective.create') {
        const created = fromDomainResult(
          createObjective(
            deps.ids.generate('objective'),
            parent.value.id,
            command.payload.input,
            deps.clock.now(),
          ),
        );

        if (!created.ok) return created;

        const objective = created.value;

        const payload: ObjectiveCreatedPayload = {
          objectiveId: objective.id,
          title: objective.title,
          position: objective.position,
          missionId: objective.missionId,
          required: objective.required,
          status: objective.status,
          revision: objective.revision,
        };

        const event = deps.eventFactory.create(
          'objective.created',
          payload,
          campaignContext,
        );

        if (!event.ok) return event;

        const saved = await deps.objectives.create(objective);

        if (!saved.ok) return saved;

        const appended = await deps.campaignEvents.append(event.value);

        if (!appended.ok) return appended;

        return applicationSuccess(objective);
      }

      const { objectiveId, expectedRevision } = command.payload;

      const stored = await deps.objectives.getById(
        parent.value.id,
        objectiveId,
      );

      if (!stored.ok) return stored;

      const previous = stored.value;

      if (previous.revision !== expectedRevision) {
        return applicationFailure(
          createApplicationError('CONFLICT', 'Objective revision conflict.', {
            objectiveId,
            expectedRevision,
            actualRevision: previous.revision,
          }),
        );
      }

      const updated = fromDomainResult(
        command.type === 'objective.update'
          ? updateObjective(previous, command.payload.changes, deps.clock.now())
          : transitionObjective(
              previous,
              command.payload.status,
              deps.clock.now(),
            ),
      );

      if (!updated.ok) return updated;

      const objective = updated.value;

      let event: ApplicationResult<ObjectiveApplicationEvent>;

      if (command.type === 'objective.update') {
        const payload: ObjectiveUpdatedPayload = {
          objectiveId: objective.id,
          previousRevision: previous.revision,
          revision: objective.revision,
          changedFields: EDITABLE_FIELDS.filter(
            (field) => previous[field] !== objective[field],
          ),
        };

        event = deps.eventFactory.create(
          'objective.updated',
          payload,
          campaignContext,
        );
      } else {
        const payload: ObjectiveStatusChangedPayload = {
          objectiveId: objective.id,
          previousStatus: previous.status,
          status: objective.status,
          previousRevision: previous.revision,
          revision: objective.revision,
        };

        event = deps.eventFactory.create(
          'objective.status-changed',
          payload,
          campaignContext,
        );
      }

      if (!event.ok) return event;

      const saved = await deps.objectives.update(objective, expectedRevision);

      if (!saved.ok) return saved;

      const appended = await deps.campaignEvents.append(event.value);

      if (!appended.ok) return appended;

      return applicationSuccess(objective);
    });
  }
}
