import {
  createParticipant,
  updateParticipant,
  transitionParticipant,
} from '@domain/campaign/participants';

import type {
  CampaignParticipant,
  ParticipantDetails,
} from '@domain/campaign/participants';

import {
  applicationFailure,
  applicationSuccess,
  fromDomainResult,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { withCampaignContext } from '@application/shared/execution-context';

import type { ExecutionContext } from '@application/shared/execution-context';

import type { ParticipantCommand } from '@application/commands/participant.commands';

import type { CommandHandler } from '@application/commands/command';

import type {
  ParticipantApplicationEvent,
  ParticipantCreatedPayload,
  ParticipantUpdatedPayload,
  ParticipantStatusChangedPayload,
} from '@application/events/participant-events';

import type { ParticipantDependencies } from './participant-dependencies';

const EDITABLE_FIELDS = [
  'name',
  'alias',
  'role',
  'participationType',
  'notes',
] as const satisfies readonly (keyof ParticipantDetails)[];

export class ParticipantCommandHandler implements CommandHandler<
  ParticipantCommand,
  CampaignParticipant
> {
  constructor(private readonly dependencies: ParticipantDependencies) {}

  async execute(
    command: ParticipantCommand,
    context: ExecutionContext,
  ): Promise<ApplicationResult<CampaignParticipant>> {
    const deps = this.dependencies;

    if (
      command.type !== 'participant.create' &&
      command.type !== 'participant.update' &&
      command.type !== 'participant.transition'
    ) {
      return applicationFailure(
        createApplicationError(
          'VALIDATION_ERROR',
          'Unknown participant command.',
        ),
      );
    }

    if (command.type !== 'participant.create') {
      const revision = command.payload.expectedRevision;

      if (
        !Number.isSafeInteger(revision) ||
        revision < 1 ||
        revision >= Number.MAX_SAFE_INTEGER
      ) {
        return applicationFailure(
          createApplicationError(
            'VALIDATION_ERROR',
            'Expected participant revision is invalid.',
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

      if (command.type === 'participant.create') {
        const created = fromDomainResult(
          createParticipant(
            deps.ids.generate('participant'),
            parent.value.id,
            command.payload.input,
            deps.clock.now(),
          ),
        );

        if (!created.ok) return created;

        const participant = created.value;

        const payload: ParticipantCreatedPayload = {
          participantId: participant.id,
          name: participant.name,
          participationType: participant.participationType,
          status: participant.status,
          revision: participant.revision,
        };

        const event = deps.eventFactory.create(
          'participant.created',
          payload,
          campaignContext,
        );

        if (!event.ok) return event;

        const saved = await deps.participants.create(participant);

        if (!saved.ok) return saved;

        const appended = await deps.campaignEvents.append(event.value);

        if (!appended.ok) return appended;

        return applicationSuccess(participant);
      }

      const { participantId, expectedRevision } = command.payload;

      const stored = await deps.participants.getById(
        parent.value.id,
        participantId,
      );

      if (!stored.ok) return stored;

      const previous = stored.value;

      if (previous.revision !== expectedRevision) {
        return applicationFailure(
          createApplicationError('CONFLICT', 'Participant revision conflict.', {
            participantId,
            expectedRevision,
            actualRevision: previous.revision,
          }),
        );
      }

      const updated = fromDomainResult(
        command.type === 'participant.update'
          ? updateParticipant(
              previous,
              command.payload.changes,
              deps.clock.now(),
            )
          : transitionParticipant(
              previous,
              command.payload.status,
              deps.clock.now(),
            ),
      );

      if (!updated.ok) return updated;

      const participant = updated.value;

      let event: ApplicationResult<ParticipantApplicationEvent>;

      if (command.type === 'participant.update') {
        const payload: ParticipantUpdatedPayload = {
          participantId,
          previousRevision: previous.revision,
          revision: participant.revision,
          changedFields: EDITABLE_FIELDS.filter(
            (field) => previous[field] !== participant[field],
          ),
        };

        event = deps.eventFactory.create(
          'participant.updated',
          payload,
          campaignContext,
        );
      } else {
        const payload: ParticipantStatusChangedPayload = {
          participantId,
          previousStatus: previous.status,
          status: participant.status,
          previousRevision: previous.revision,
          revision: participant.revision,
        };

        event = deps.eventFactory.create(
          'participant.status-changed',
          payload,
          campaignContext,
        );
      }

      if (!event.ok) return event;

      const saved = await deps.participants.update(
        participant,
        expectedRevision,
      );

      if (!saved.ok) return saved;

      const appended = await deps.campaignEvents.append(event.value);

      if (!appended.ok) return appended;

      return applicationSuccess(participant);
    });
  }
}
