import {
  createScene,
  updateScene,
  transitionScene,
} from '@domain/narrative/scenes';

import type { Scene, SceneDetails } from '@domain/narrative/scenes';

import {
  applicationFailure,
  applicationSuccess,
  fromDomainResult,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { withCampaignContext } from '@application/shared/execution-context';

import type { ExecutionContext } from '@application/shared/execution-context';

import type { SceneCommand } from '@application/commands/scene.commands';

import type { CommandHandler } from '@application/commands/command';

import type {
  SceneApplicationEvent,
  SceneCreatedPayload,
  SceneUpdatedPayload,
  SceneStatusChangedPayload,
} from '@application/events/scene-events';

import type { SceneDependencies } from './scene-dependencies';

const EDITABLE_FIELDS = [
  'title',
  'description',
  'position',
  'missionId',
  'location',
  'outcome',
] as const satisfies readonly (keyof SceneDetails)[];

export class SceneCommandHandler implements CommandHandler<
  SceneCommand,
  Scene
> {
  constructor(private readonly dependencies: SceneDependencies) {}

  async execute(
    command: SceneCommand,
    context: ExecutionContext,
  ): Promise<ApplicationResult<Scene>> {
    const deps = this.dependencies;

    if (
      command.type !== 'scene.create' &&
      command.type !== 'scene.update' &&
      command.type !== 'scene.transition'
    ) {
      return applicationFailure(
        createApplicationError('VALIDATION_ERROR', 'Unknown scene command.'),
      );
    }

    if (command.type !== 'scene.create') {
      const revision = command.payload.expectedRevision;

      if (
        !Number.isSafeInteger(revision) ||
        revision < 1 ||
        revision >= Number.MAX_SAFE_INTEGER
      ) {
        return applicationFailure(
          createApplicationError(
            'VALIDATION_ERROR',
            'Expected scene revision is invalid.',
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

      if (command.type === 'scene.create') {
        const created = fromDomainResult(
          createScene(
            deps.ids.generate('scene'),
            parent.value.id,
            command.payload.input,
            deps.clock.now(),
          ),
        );

        if (!created.ok) return created;

        const scene = created.value;

        const payload: SceneCreatedPayload = {
          sceneId: scene.id,
          title: scene.title,
          position: scene.position,
          missionId: scene.missionId ?? null,
          location: scene.location ?? null,
          status: scene.status,
          revision: scene.revision,
        };

        const event = deps.eventFactory.create(
          'scene.created',
          payload,
          campaignContext,
        );

        if (!event.ok) return event;

        const saved = await deps.scenes.create(scene);

        if (!saved.ok) return saved;

        const appended = await deps.campaignEvents.append(event.value);

        if (!appended.ok) return appended;

        return applicationSuccess(scene);
      }

      const { sceneId, expectedRevision } = command.payload;

      const stored = await deps.scenes.getById(parent.value.id, sceneId);

      if (!stored.ok) return stored;

      const previous = stored.value;

      if (previous.revision !== expectedRevision) {
        return applicationFailure(
          createApplicationError('CONFLICT', 'Scene revision conflict.', {
            sceneId,
            expectedRevision,
            actualRevision: previous.revision,
          }),
        );
      }

      const updated = fromDomainResult(
        command.type === 'scene.update'
          ? updateScene(previous, command.payload.changes, deps.clock.now())
          : transitionScene(previous, command.payload.status, deps.clock.now()),
      );

      if (!updated.ok) return updated;

      const scene = updated.value;

      let event: ApplicationResult<SceneApplicationEvent>;

      if (command.type === 'scene.update') {
        const payload: SceneUpdatedPayload = {
          sceneId: scene.id,
          previousRevision: previous.revision,
          revision: scene.revision,
          changedFields: EDITABLE_FIELDS.filter(
            (field) => previous[field] !== scene[field],
          ),
        };

        event = deps.eventFactory.create(
          'scene.updated',
          payload,
          campaignContext,
        );
      } else {
        const payload: SceneStatusChangedPayload = {
          sceneId: scene.id,
          previousStatus: previous.status,
          status: scene.status,
          previousRevision: previous.revision,
          revision: scene.revision,
        };

        event = deps.eventFactory.create(
          'scene.status-changed',
          payload,
          campaignContext,
        );
      }

      if (!event.ok) return event;

      const saved = await deps.scenes.update(scene, expectedRevision);

      if (!saved.ok) return saved;

      const appended = await deps.campaignEvents.append(event.value);

      if (!appended.ok) return appended;

      return applicationSuccess(scene);
    });
  }
}
