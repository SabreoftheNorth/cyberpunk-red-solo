import {
  createSession,
  updateSession,
  transitionSession,
} from '@domain/narrative/sessions';

import type { Session, SessionDetails } from '@domain/narrative/sessions';

import {
  applicationFailure,
  applicationSuccess,
  fromDomainResult,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { withCampaignContext } from '@application/shared/execution-context';

import type { ExecutionContext } from '@application/shared/execution-context';

import type { SessionCommand } from '@application/commands/session.commands';

import type { CommandHandler } from '@application/commands/command';

import type {
  SessionApplicationEvent,
  SessionCreatedPayload,
  SessionUpdatedPayload,
  SessionStatusChangedPayload,
} from '@application/events/session-events';

import type { SessionDependencies } from './session-dependencies';

const EDITABLE_FIELDS = [
  'title',
  'number',
  'summary',
  'notes',
  'missionIds',
  'sceneIds',
] as const satisfies readonly (keyof SessionDetails)[];

export class SessionCommandHandler implements CommandHandler<
  SessionCommand,
  Session
> {
  constructor(private readonly dependencies: SessionDependencies) {}

  async execute(
    command: SessionCommand,
    context: ExecutionContext,
  ): Promise<ApplicationResult<Session>> {
    const deps = this.dependencies;

    if (
      command.type !== 'session.create' &&
      command.type !== 'session.update' &&
      command.type !== 'session.transition'
    ) {
      return applicationFailure(
        createApplicationError('VALIDATION_ERROR', 'Unknown session command.'),
      );
    }

    if (command.type !== 'session.create') {
      const revision = command.payload.expectedRevision;

      if (
        !Number.isSafeInteger(revision) ||
        revision < 1 ||
        revision >= Number.MAX_SAFE_INTEGER
      ) {
        return applicationFailure(
          createApplicationError(
            'VALIDATION_ERROR',
            'Expected session revision is invalid.',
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

      if (command.type === 'session.create') {
        const created = fromDomainResult(
          createSession(
            deps.ids.generate('session'),
            parent.value.id,
            command.payload.input,
            deps.clock.now(),
          ),
        );

        if (!created.ok) return created;

        const session = created.value;

        const payload: SessionCreatedPayload = {
          sessionId: session.id,
          title: session.title,
          number: session.number,
          missionIds: session.missionIds,
          sceneIds: session.sceneIds,
          status: session.status,
          revision: session.revision,
        };

        const event = deps.eventFactory.create(
          'session.created',
          payload,
          campaignContext,
        );

        if (!event.ok) return event;

        const saved = await deps.sessions.create(session);

        if (!saved.ok) return saved;

        const appended = await deps.campaignEvents.append(event.value);

        if (!appended.ok) return appended;

        return applicationSuccess(session);
      }

      const { sessionId, expectedRevision } = command.payload;

      const stored = await deps.sessions.getById(parent.value.id, sessionId);

      if (!stored.ok) return stored;

      const previous = stored.value;

      if (previous.revision !== expectedRevision) {
        return applicationFailure(
          createApplicationError('CONFLICT', 'Session revision conflict.', {
            sessionId,
            expectedRevision,
            actualRevision: previous.revision,
          }),
        );
      }

      const updated = fromDomainResult(
        command.type === 'session.update'
          ? updateSession(previous, command.payload.changes, deps.clock.now())
          : transitionSession(
              previous,
              command.payload.status,
              deps.clock.now(),
            ),
      );

      if (!updated.ok) return updated;

      const session = updated.value;

      let event: ApplicationResult<SessionApplicationEvent>;

      if (command.type === 'session.update') {
        const payload: SessionUpdatedPayload = {
          sessionId: session.id,
          previousRevision: previous.revision,
          revision: session.revision,
          changedFields: EDITABLE_FIELDS.filter(
            (field) =>
              JSON.stringify(previous[field]) !==
              JSON.stringify(session[field]),
          ),
        };

        event = deps.eventFactory.create(
          'session.updated',
          payload,
          campaignContext,
        );
      } else {
        const payload: SessionStatusChangedPayload = {
          sessionId: session.id,
          previousStatus: previous.status,
          status: session.status,
          previousRevision: previous.revision,
          revision: session.revision,
        };

        event = deps.eventFactory.create(
          'session.status-changed',
          payload,
          campaignContext,
        );
      }

      if (!event.ok) return event;

      const saved = await deps.sessions.update(session, expectedRevision);

      if (!saved.ok) return saved;

      const appended = await deps.campaignEvents.append(event.value);

      if (!appended.ok) return appended;

      return applicationSuccess(session);
    });
  }
}
