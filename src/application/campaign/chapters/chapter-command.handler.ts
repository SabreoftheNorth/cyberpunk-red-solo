import {
  createChapter,
  updateChapter,
  transitionChapter,
} from '@domain/narrative/chapters';

import type { Chapter, ChapterDetails } from '@domain/narrative/chapters';

import {
  applicationFailure,
  applicationSuccess,
  fromDomainResult,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { withCampaignContext } from '@application/shared/execution-context';

import type { ExecutionContext } from '@application/shared/execution-context';

import type { ChapterCommand } from '@application/commands/chapter.commands';

import type { CommandHandler } from '@application/commands/command';

import type {
  ChapterApplicationEvent,
  ChapterCreatedPayload,
  ChapterUpdatedPayload,
  ChapterStatusChangedPayload,
} from '@application/events/chapter-events';

import type { ChapterDependencies } from './chapter-dependencies';

const EDITABLE_FIELDS = [
  'title',
  'description',
  'position',
  'notes',
] as const satisfies readonly (keyof ChapterDetails)[];

export class ChapterCommandHandler implements CommandHandler<
  ChapterCommand,
  Chapter
> {
  constructor(private readonly dependencies: ChapterDependencies) {}

  async execute(
    command: ChapterCommand,
    context: ExecutionContext,
  ): Promise<ApplicationResult<Chapter>> {
    const deps = this.dependencies;

    if (
      command.type !== 'chapter.create' &&
      command.type !== 'chapter.update' &&
      command.type !== 'chapter.transition'
    ) {
      return applicationFailure(
        createApplicationError('VALIDATION_ERROR', 'Unknown chapter command.'),
      );
    }

    if (command.type !== 'chapter.create') {
      const revision = command.payload.expectedRevision;

      if (
        !Number.isSafeInteger(revision) ||
        revision < 1 ||
        revision >= Number.MAX_SAFE_INTEGER
      ) {
        return applicationFailure(
          createApplicationError(
            'VALIDATION_ERROR',
            'Expected chapter revision is invalid.',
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

      if (command.type === 'chapter.create') {
        const created = fromDomainResult(
          createChapter(
            deps.ids.generate('chapter'),
            parent.value.id,
            command.payload.input,
            deps.clock.now(),
          ),
        );

        if (!created.ok) return created;

        const chapter = created.value;

        const payload: ChapterCreatedPayload = {
          chapterId: chapter.id,
          title: chapter.title,
          position: chapter.position,
          status: chapter.status,
          revision: chapter.revision,
        };

        const event = deps.eventFactory.create(
          'chapter.created',
          payload,
          campaignContext,
        );

        if (!event.ok) return event;

        const saved = await deps.chapters.create(chapter);

        if (!saved.ok) return saved;

        const appended = await deps.campaignEvents.append(event.value);

        if (!appended.ok) return appended;

        return applicationSuccess(chapter);
      }

      const { chapterId, expectedRevision } = command.payload;

      const stored = await deps.chapters.getById(parent.value.id, chapterId);

      if (!stored.ok) return stored;

      const previous = stored.value;

      if (previous.revision !== expectedRevision) {
        return applicationFailure(
          createApplicationError('CONFLICT', 'Chapter revision conflict.', {
            chapterId,
            expectedRevision,
            actualRevision: previous.revision,
          }),
        );
      }

      const updated = fromDomainResult(
        command.type === 'chapter.update'
          ? updateChapter(previous, command.payload.changes, deps.clock.now())
          : transitionChapter(
              previous,
              command.payload.status,
              deps.clock.now(),
            ),
      );

      if (!updated.ok) return updated;

      const chapter = updated.value;

      let event: ApplicationResult<ChapterApplicationEvent>;

      if (command.type === 'chapter.update') {
        const payload: ChapterUpdatedPayload = {
          chapterId: chapter.id,
          previousRevision: previous.revision,
          revision: chapter.revision,
          changedFields: EDITABLE_FIELDS.filter(
            (field) => previous[field] !== chapter[field],
          ),
        };

        event = deps.eventFactory.create(
          'chapter.updated',
          payload,
          campaignContext,
        );
      } else {
        const payload: ChapterStatusChangedPayload = {
          chapterId: chapter.id,
          previousStatus: previous.status,
          status: chapter.status,
          previousRevision: previous.revision,
          revision: chapter.revision,
        };

        event = deps.eventFactory.create(
          'chapter.status-changed',
          payload,
          campaignContext,
        );
      }

      if (!event.ok) return event;

      const saved = await deps.chapters.update(chapter, expectedRevision);

      if (!saved.ok) return saved;

      const appended = await deps.campaignEvents.append(event.value);

      if (!appended.ok) return appended;

      return applicationSuccess(chapter);
    });
  }
}
