import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';
import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import type { Campaign } from '@domain/campaign';
import type { Chapter } from '@domain/narrative/chapters';
import type { ChapterCommand } from '@application/commands/chapter.commands';

let deps: ReturnType<typeof createDependencies>;
let campaign: Campaign;
let otherCampaign: Campaign;

async function seedCampaign(name: string): Promise<Campaign> {
  const result = await deps.campaignServices.commands.create.execute(
    {
      type: 'campaign.create',
      payload: { name, approach: 'hybrid' },
    },
    deps.executionContexts.create(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function execute(command: ChapterCommand) {
  return deps.chapterServices.commands.execute.execute(
    command,
    deps.executionContexts.create(),
  );
}

async function seedChapter(position = 1, owner = campaign): Promise<Chapter> {
  const result = await execute({
    type: 'chapter.create',
    payload: {
      campaignId: owner.id,
      input: {
        title: 'Example chapter',
        position,
      },
    },
  });

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function list(owner = campaign) {
  return deps.chapterServices.queries.list.execute(
    {
      type: 'chapter.list',
      parameters: { campaignId: owner.id },
    },
    deps.executionContexts.create(),
  );
}

function update(chapter: Chapter, position: number) {
  return execute({
    type: 'chapter.update',
    payload: {
      campaignId: chapter.campaignId,
      chapterId: chapter.id,
      expectedRevision: chapter.revision,
      changes: { position },
    },
  });
}

beforeEach(async () => {
  deps = createDependencies(`chapter-commands-${crypto.randomUUID()}`);

  await deps.database.open();

  campaign = await seedCampaign('Example campaign');
  otherCampaign = await seedCampaign('Other campaign');
});

afterEach(async () => {
  vi.restoreAllMocks();
  deps.database.close();
  await deps.database.delete();
});

describe('Chapter application services', () => {
  it('supports campaigns without chapters', async () => {
    expect(await list()).toEqual({ ok: true, value: [] });
  });

  it('creates chapters with planned status', async () => {
    const chapter = await seedChapter(3);

    expect(chapter).toMatchObject({
      campaignId: campaign.id,
      position: 3,
      status: 'planned',
      revision: 1,
    });

    expect(await deps.database.chapters.get(chapter.id)).toEqual(chapter);
  });

  it('records creation events with operation identity', async () => {
    const context = deps.executionContexts.create();

    const result = await deps.chapterServices.commands.execute.execute(
      {
        type: 'chapter.create',
        payload: {
          campaignId: campaign.id,
          input: {
            title: 'Opening chapter',
            position: 1,
          },
        },
      },
      context,
    );

    if (!result.ok) throw new Error(result.error.message);

    const events = await deps.database.campaignEvents
      .where('campaignId')
      .equals(campaign.id)
      .toArray();

    expect(events).toContainEqual(
      expect.objectContaining({
        type: 'chapter.created',
        campaignId: campaign.id,
        operationId: context.operationId,
        payload: expect.objectContaining({
          chapterId: result.value.id,
          title: 'Opening chapter',
          position: 1,
          status: 'planned',
          revision: 1,
        }),
      }),
    );
  });

  it('rejects invalid chapter details without writing events', async () => {
    const count = await deps.database.campaignEvents.count();

    const result = await execute({
      type: 'chapter.create',
      payload: {
        campaignId: campaign.id,
        input: { title: '', position: 0 },
      },
    });

    expect(result.ok).toBe(false);
    expect(await deps.database.chapters.count()).toBe(0);
    expect(await deps.database.campaignEvents.count()).toBe(count);
  });

  it('rejects missing parent campaigns', async () => {
    const result = await execute({
      type: 'chapter.create',
      payload: {
        campaignId: deps.ids.generate('campaign'),
        input: { title: 'Orphan chapter', position: 1 },
      },
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('supports duplicate chapter titles and positions', async () => {
    const first = await seedChapter();
    const second = await seedChapter();

    expect(first.id).not.toBe(second.id);
    expect(first.title).toBe(second.title);
    expect(first.position).toBe(second.position);
  });

  it('returns chapters in narrative order', async () => {
    const third = await seedChapter(3);
    const first = await seedChapter(1);
    const second = await seedChapter(2);

    expect(await list()).toEqual({
      ok: true,
      value: [first, second, third],
    });
  });

  it('reorders chapters and records changed fields', async () => {
    const first = await seedChapter(1);
    const second = await seedChapter(2);

    const result = await update(first, 3);

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).toMatchObject({
      id: first.id,
      position: 3,
      revision: 2,
    });

    expect(await list()).toEqual({
      ok: true,
      value: [second, result.value],
    });

    const events = await deps.database.campaignEvents.toArray();

    expect(events).toContainEqual(
      expect.objectContaining({
        type: 'chapter.updated',
        payload: expect.objectContaining({
          chapterId: first.id,
          previousRevision: 1,
          revision: 2,
          changedFields: ['position'],
        }),
      }),
    );
  });

  it('rejects stale revisions without additional events', async () => {
    const original = await seedChapter();

    expect((await update(original, 2)).ok).toBe(true);

    const count = await deps.database.campaignEvents.count();

    expect(await update(original, 3)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await deps.database.campaignEvents.count()).toBe(count);

    expect(await deps.database.chapters.get(original.id)).toMatchObject({
      position: 2,
      revision: 2,
    });
  });

  it('isolates chapter queries by campaign', async () => {
    const first = await seedChapter();
    const second = await seedChapter(1, otherCampaign);

    expect(await list()).toEqual({
      ok: true,
      value: [first],
    });

    expect(await list(otherCampaign)).toEqual({
      ok: true,
      value: [second],
    });

    const result = await deps.chapterServices.queries.get.execute(
      {
        type: 'chapter.get',
        parameters: {
          campaignId: campaign.id,
          chapterId: second.id,
        },
      },
      deps.executionContexts.create(),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('rejects cross-campaign mutations', async () => {
    const original = await seedChapter(1, otherCampaign);

    const result = await execute({
      type: 'chapter.update',
      payload: {
        campaignId: campaign.id,
        chapterId: original.id,
        expectedRevision: original.revision,
        changes: { position: 2 },
      },
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await deps.database.chapters.get(original.id)).toEqual(original);
  });

  it('records lifecycle changes without changing campaign progress', async () => {
    const chapter = await seedChapter();

    const result = await execute({
      type: 'chapter.transition',
      payload: {
        campaignId: campaign.id,
        chapterId: chapter.id,
        expectedRevision: chapter.revision,
        status: 'completed',
      },
    });

    expect(result).toMatchObject({
      ok: true,
      value: { status: 'completed', revision: 2 },
    });

    expect(await deps.database.campaigns.get(campaign.id)).toEqual(campaign);

    expect(await deps.database.campaignEvents.toArray()).toContainEqual(
      expect.objectContaining({
        type: 'chapter.status-changed',
        payload: expect.objectContaining({
          chapterId: chapter.id,
          previousStatus: 'planned',
          status: 'completed',
          previousRevision: 1,
          revision: 2,
        }),
      }),
    );
  });

  it('rejects redundant status transitions', async () => {
    const chapter = await seedChapter();
    const count = await deps.database.campaignEvents.count();

    const result = await execute({
      type: 'chapter.transition',
      payload: {
        campaignId: campaign.id,
        chapterId: chapter.id,
        expectedRevision: chapter.revision,
        status: 'planned',
      },
    });

    expect(result.ok).toBe(false);

    expect(await deps.database.chapters.get(chapter.id)).toEqual(chapter);

    expect(await deps.database.campaignEvents.count()).toBe(count);
  });

  it('does not change workspace selection', async () => {
    const selected = await deps.campaignServices.commands.select.execute(
      {
        type: 'workspace.select-campaign',
        payload: { campaignId: otherCampaign.id },
      },
      deps.executionContexts.create(),
    );

    expect(selected.ok).toBe(true);

    await seedChapter();

    expect(await deps.workspaceSelection.getSelectedCampaignId()).toEqual({
      ok: true,
      value: otherCampaign.id,
    });
  });

  it('protects archived campaigns while preserving chapter access', async () => {
    const chapter = await seedChapter();

    const archived = await deps.campaignServices.commands.lifecycle.execute(
      {
        type: 'campaign.archive',
        payload: {
          campaignId: campaign.id,
          expectedRevision: campaign.revision,
        },
      },
      deps.executionContexts.create(),
    );

    if (!archived.ok) throw new Error(archived.error.message);

    expect(await list()).toEqual({
      ok: true,
      value: [chapter],
    });

    const commands: ChapterCommand[] = [
      {
        type: 'chapter.create',
        payload: {
          campaignId: campaign.id,
          input: { title: 'Blocked chapter', position: 2 },
        },
      },
      {
        type: 'chapter.update',
        payload: {
          campaignId: campaign.id,
          chapterId: chapter.id,
          expectedRevision: chapter.revision,
          changes: { position: 2 },
        },
      },
      {
        type: 'chapter.transition',
        payload: {
          campaignId: campaign.id,
          chapterId: chapter.id,
          expectedRevision: chapter.revision,
          status: 'skipped',
        },
      },
    ];

    for (const command of commands) {
      expect(await execute(command)).toMatchObject({
        ok: false,
        error: { code: 'CONFLICT' },
      });
    }

    const restored = await deps.campaignServices.commands.lifecycle.execute(
      {
        type: 'campaign.restore',
        payload: {
          campaignId: campaign.id,
          expectedRevision: archived.value.revision,
        },
      },
      deps.executionContexts.create(),
    );

    expect(restored.ok).toBe(true);
    expect((await update(chapter, 2)).ok).toBe(true);
  });

  it.each(['create', 'update', 'transition'] as const)(
    'rolls back %s when event recording fails',
    async (operation) => {
      const original = await seedChapter();

      const recordsBefore = await deps.database.chapters.toArray();
      const eventsBefore = await deps.database.campaignEvents.toArray();

      const append = deps.campaignEvents.append.bind(deps.campaignEvents);

      vi.spyOn(deps.campaignEvents, 'append').mockImplementation(
        async (event) => {
          const written = await append(event);

          if (!written.ok) return written;

          return applicationFailure(
            createApplicationError(
              'PERSISTENCE_ERROR',
              'Synthetic failure after event insertion',
            ),
          );
        },
      );

      const commands: Record<typeof operation, ChapterCommand> = {
        create: {
          type: 'chapter.create',
          payload: {
            campaignId: campaign.id,
            input: { title: 'Rollback chapter', position: 2 },
          },
        },
        update: {
          type: 'chapter.update',
          payload: {
            campaignId: campaign.id,
            chapterId: original.id,
            expectedRevision: original.revision,
            changes: { position: 3 },
          },
        },
        transition: {
          type: 'chapter.transition',
          payload: {
            campaignId: campaign.id,
            chapterId: original.id,
            expectedRevision: original.revision,
            status: 'completed',
          },
        },
      };

      expect((await execute(commands[operation])).ok).toBe(false);

      expect(await deps.database.chapters.toArray()).toEqual(recordsBefore);

      expect(await deps.database.campaignEvents.toArray()).toEqual(
        eventsBefore,
      );
    },
  );
});
