import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';
import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import type { Campaign } from '@domain/campaign';
import type {
  Mission,
  CreateMissionInput,
  UpdateMissionInput,
} from '@domain/narrative/missions';

import type { Chapter } from '@domain/narrative/chapters';
import type { MissionCommand } from '@application/commands/mission.commands';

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

function execute(command: MissionCommand) {
  return deps.missionServices.commands.execute.execute(
    command,
    deps.executionContexts.create(),
  );
}

async function seedMission(position = 1, owner = campaign): Promise<Mission> {
  const result = await execute({
    type: 'mission.create',
    payload: {
      campaignId: owner.id,
      input: {
        category: 'main',
        origin: 'authored',
        title: 'Example mission',
        position,
      },
    },
  });

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function list(owner = campaign) {
  return deps.missionServices.queries.list.execute(
    {
      type: 'mission.list',
      parameters: { campaignId: owner.id },
    },
    deps.executionContexts.create(),
  );
}

function update(mission: Mission, position: number) {
  return execute({
    type: 'mission.update',
    payload: {
      campaignId: mission.campaignId,
      missionId: mission.id,
      expectedRevision: mission.revision,
      changes: { position },
    },
  });
}

beforeEach(async () => {
  deps = createDependencies(`mission-commands-${crypto.randomUUID()}`);

  await deps.database.open();

  campaign = await seedCampaign('Example campaign');
  otherCampaign = await seedCampaign('Other campaign');
});

afterEach(async () => {
  vi.restoreAllMocks();
  deps.database.close();
  await deps.database.delete();
});

describe('Mission application services', () => {
  it('supports campaigns without missions', async () => {
    expect(await list()).toEqual({ ok: true, value: [] });
  });

  it('creates missions with planned status', async () => {
    const mission = await seedMission(3);

    expect(mission).toMatchObject({
      campaignId: campaign.id,
      position: 3,
      status: 'planned',
      revision: 1,
    });

    expect(await deps.database.missions.get(mission.id)).toEqual(mission);
  });

  it('records creation events with operation identity', async () => {
    const context = deps.executionContexts.create();

    const result = await deps.missionServices.commands.execute.execute(
      {
        type: 'mission.create',
        payload: {
          campaignId: campaign.id,
          input: {
            category: 'main',
            origin: 'authored',
            title: 'Opening mission',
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
        type: 'mission.created',
        campaignId: campaign.id,
        operationId: context.operationId,
        payload: expect.objectContaining({
          missionId: result.value.id,
          title: 'Opening mission',
          position: 1,
          status: 'planned',
          revision: 1,
        }),
      }),
    );
  });

  it('rejects invalid mission details without writing events', async () => {
    const count = await deps.database.campaignEvents.count();

    const result = await execute({
      type: 'mission.create',
      payload: {
        campaignId: campaign.id,
        input: { category: 'main', origin: 'authored', title: '', position: 0 },
      },
    });

    expect(result.ok).toBe(false);
    expect(await deps.database.missions.count()).toBe(0);
    expect(await deps.database.campaignEvents.count()).toBe(count);
  });

  it('rejects missing parent campaigns', async () => {
    const result = await execute({
      type: 'mission.create',
      payload: {
        campaignId: deps.ids.generate('campaign'),
        input: {
          category: 'main',
          origin: 'authored',
          title: 'Orphan mission',
          position: 1,
        },
      },
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('supports duplicate mission titles and positions', async () => {
    const first = await seedMission();
    const second = await seedMission();

    expect(first.id).not.toBe(second.id);
    expect(first.title).toBe(second.title);
    expect(first.position).toBe(second.position);
  });

  it('returns missions in narrative order', async () => {
    const third = await seedMission(3);
    const first = await seedMission(1);
    const second = await seedMission(2);

    expect(await list()).toEqual({
      ok: true,
      value: [first, second, third],
    });
  });

  it('reorders missions and records changed fields', async () => {
    const first = await seedMission(1);
    const second = await seedMission(2);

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
        type: 'mission.updated',
        payload: expect.objectContaining({
          missionId: first.id,
          previousRevision: 1,
          revision: 2,
          changedFields: ['position'],
        }),
      }),
    );
  });

  it('rejects stale revisions without additional events', async () => {
    const original = await seedMission();

    expect((await update(original, 2)).ok).toBe(true);

    const count = await deps.database.campaignEvents.count();

    expect(await update(original, 3)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await deps.database.campaignEvents.count()).toBe(count);

    expect(await deps.database.missions.get(original.id)).toMatchObject({
      position: 2,
      revision: 2,
    });
  });

  it('isolates mission queries by campaign', async () => {
    const first = await seedMission();
    const second = await seedMission(1, otherCampaign);

    expect(await list()).toEqual({
      ok: true,
      value: [first],
    });

    expect(await list(otherCampaign)).toEqual({
      ok: true,
      value: [second],
    });

    const result = await deps.missionServices.queries.get.execute(
      {
        type: 'mission.get',
        parameters: {
          campaignId: campaign.id,
          missionId: second.id,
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
    const original = await seedMission(1, otherCampaign);

    const result = await execute({
      type: 'mission.update',
      payload: {
        campaignId: campaign.id,
        missionId: original.id,
        expectedRevision: original.revision,
        changes: { position: 2 },
      },
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await deps.database.missions.get(original.id)).toEqual(original);
  });

  it('records lifecycle changes without changing campaign progress', async () => {
    const mission = await seedMission();

    const result = await execute({
      type: 'mission.transition',
      payload: {
        campaignId: campaign.id,
        missionId: mission.id,
        expectedRevision: mission.revision,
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
        type: 'mission.status-changed',
        payload: expect.objectContaining({
          missionId: mission.id,
          previousStatus: 'planned',
          status: 'completed',
          previousRevision: 1,
          revision: 2,
        }),
      }),
    );
  });

  it('rejects redundant status transitions', async () => {
    const mission = await seedMission();
    const count = await deps.database.campaignEvents.count();

    const result = await execute({
      type: 'mission.transition',
      payload: {
        campaignId: campaign.id,
        missionId: mission.id,
        expectedRevision: mission.revision,
        status: 'planned',
      },
    });

    expect(result.ok).toBe(false);

    expect(await deps.database.missions.get(mission.id)).toEqual(mission);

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

    await seedMission();

    expect(await deps.workspaceSelection.getSelectedCampaignId()).toEqual({
      ok: true,
      value: otherCampaign.id,
    });
  });

  it('protects archived campaigns while preserving mission access', async () => {
    const mission = await seedMission();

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
      value: [mission],
    });

    const commands: MissionCommand[] = [
      {
        type: 'mission.create',
        payload: {
          campaignId: campaign.id,
          input: {
            category: 'main',
            origin: 'authored',
            title: 'Blocked mission',
            position: 2,
          },
        },
      },
      {
        type: 'mission.update',
        payload: {
          campaignId: campaign.id,
          missionId: mission.id,
          expectedRevision: mission.revision,
          changes: { position: 2 },
        },
      },
      {
        type: 'mission.transition',
        payload: {
          campaignId: campaign.id,
          missionId: mission.id,
          expectedRevision: mission.revision,
          status: 'abandoned',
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
    expect((await update(mission, 2)).ok).toBe(true);
  });

  it.each(['create', 'update', 'transition'] as const)(
    'rolls back %s when event recording fails',
    async (operation) => {
      const original = await seedMission();

      const recordsBefore = await deps.database.missions.toArray();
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

      const commands: Record<typeof operation, MissionCommand> = {
        create: {
          type: 'mission.create',
          payload: {
            campaignId: campaign.id,
            input: {
              category: 'main',
              origin: 'authored',
              title: 'Rollback mission',
              position: 2,
            },
          },
        },
        update: {
          type: 'mission.update',
          payload: {
            campaignId: campaign.id,
            missionId: original.id,
            expectedRevision: original.revision,
            changes: { position: 3 },
          },
        },
        transition: {
          type: 'mission.transition',
          payload: {
            campaignId: campaign.id,
            missionId: original.id,
            expectedRevision: original.revision,
            status: 'completed',
          },
        },
      };

      expect((await execute(commands[operation])).ok).toBe(false);

      expect(await deps.database.missions.toArray()).toEqual(recordsBefore);

      expect(await deps.database.campaignEvents.toArray()).toEqual(
        eventsBefore,
      );
    },
  );
});

async function seedChapter(owner = campaign): Promise<Chapter> {
  const result = await deps.chapterServices.commands.execute.execute(
    {
      type: 'chapter.create',
      payload: {
        campaignId: owner.id,
        input: {
          title: 'Parent chapter',
          position: 1,
        },
      },
    },
    deps.executionContexts.create(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function createWith(changes: Partial<CreateMissionInput> = {}) {
  return execute({
    type: 'mission.create',
    payload: {
      campaignId: campaign.id,
      input: {
        title: 'Relationship test mission',
        position: 1,
        category: 'main',
        origin: 'authored',
        ...changes,
      },
    },
  });
}

function editMission(mission: Mission, changes: UpdateMissionInput) {
  return execute({
    type: 'mission.update',
    payload: {
      campaignId: mission.campaignId,
      missionId: mission.id,
      expectedRevision: mission.revision,
      changes,
    },
  });
}

describe('Mission-specific application behavior', () => {
  it('records standalone creation events with a null chapter', async () => {
    const result = await createWith({
      category: 'gig',
      origin: 'generated',
    });

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).not.toHaveProperty('chapterId');

    expect(await deps.database.campaignEvents.toArray()).toContainEqual(
      expect.objectContaining({
        type: 'mission.created',
        payload: expect.objectContaining({
          missionId: result.value.id,
          chapterId: null,
          category: 'gig',
          origin: 'generated',
        }),
      }),
    );
  });

  it('records assigned chapter identifiers in creation events', async () => {
    const chapter = await seedChapter();

    const result = await createWith({
      chapterId: chapter.id,
      category: 'side',
      origin: 'mixed',
    });

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value.chapterId).toBe(chapter.id);

    expect(await deps.database.campaignEvents.toArray()).toContainEqual(
      expect.objectContaining({
        type: 'mission.created',
        payload: expect.objectContaining({
          missionId: result.value.id,
          chapterId: chapter.id,
          category: 'side',
          origin: 'mixed',
        }),
      }),
    );
  });

  it('supports assignment, reassignment and explicit removal', async () => {
    const first = await seedChapter();
    const second = await seedChapter();
    const original = await seedMission();

    let current = original;

    for (const chapterId of [first.id, second.id, null]) {
      const result = await editMission(current, { chapterId });

      if (!result.ok) throw new Error(result.error.message);

      expect(result.value.id).toBe(original.id);
      expect(result.value.revision).toBe(current.revision + 1);

      current = result.value;

      expect(current.chapterId ?? null).toBe(chapterId);

      expect(await deps.database.campaignEvents.toArray()).toContainEqual(
        expect.objectContaining({
          type: 'mission.updated',
          payload: expect.objectContaining({
            missionId: original.id,
            revision: current.revision,
            changedFields: ['chapterId'],
          }),
        }),
      );
    }

    expect(current).not.toHaveProperty('chapterId');
    expect(current.revision).toBe(4);
    expect(await deps.database.missions.get(original.id)).toEqual(current);
  });

  it('tracks all mission-specific editable fields', async () => {
    const chapter = await seedChapter();
    const original = await seedMission();

    const result = await editMission(original, {
      chapterId: chapter.id,
      category: 'gig',
      origin: 'mixed',
      outcome: 'Contract fulfilled.',
    });

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).toMatchObject({
      chapterId: chapter.id,
      category: 'gig',
      origin: 'mixed',
      outcome: 'Contract fulfilled.',
      revision: 2,
    });

    expect(await deps.database.campaignEvents.toArray()).toContainEqual(
      expect.objectContaining({
        type: 'mission.updated',
        payload: expect.objectContaining({
          missionId: original.id,
          changedFields: ['chapterId', 'category', 'origin', 'outcome'],
        }),
      }),
    );
  });

  it('preserves chapter assignments during unrelated edits', async () => {
    const chapter = await seedChapter();
    const created = await createWith({ chapterId: chapter.id });

    if (!created.ok) throw new Error(created.error.message);

    expect(
      await editMission(created.value, { outcome: 'Success' }),
    ).toMatchObject({
      ok: true,
      value: {
        chapterId: chapter.id,
        outcome: 'Success',
      },
    });
  });

  it('rejects missing chapter assignments without recording events', async () => {
    const count = await deps.database.campaignEvents.count();

    expect(
      await createWith({
        chapterId: deps.ids.generate('chapter'),
      }),
    ).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await deps.database.missions.count()).toBe(0);
    expect(await deps.database.campaignEvents.count()).toBe(count);
  });

  it('rejects foreign chapter assignments without recording events', async () => {
    const chapter = await seedChapter(otherCampaign);
    const count = await deps.database.campaignEvents.count();

    expect(
      await createWith({
        chapterId: chapter.id,
      }),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await deps.database.missions.count()).toBe(0);
    expect(await deps.database.campaignEvents.count()).toBe(count);
  });

  it('rejects invalid reassignment atomically', async () => {
    const original = await seedMission();
    const foreign = await seedChapter(otherCampaign);
    const eventsBefore = await deps.database.campaignEvents.toArray();

    for (const [chapterId, code] of [
      [foreign.id, 'VALIDATION_ERROR'],
      [deps.ids.generate('chapter'), 'NOT_FOUND'],
    ] as const) {
      expect(await editMission(original, { chapterId })).toMatchObject({
        ok: false,
        error: { code },
      });

      expect(await deps.database.missions.get(original.id)).toEqual(original);

      expect(await deps.database.campaignEvents.toArray()).toEqual(
        eventsBefore,
      );
    }
  });

  it('does not complete parent chapters automatically', async () => {
    const chapter = await seedChapter();
    const created = await createWith({ chapterId: chapter.id });

    if (!created.ok) throw new Error(created.error.message);

    expect(
      await execute({
        type: 'mission.transition',
        payload: {
          campaignId: campaign.id,
          missionId: created.value.id,
          expectedRevision: created.value.revision,
          status: 'completed',
        },
      }),
    ).toMatchObject({
      ok: true,
      value: { status: 'completed' },
    });

    expect(await deps.database.chapters.get(chapter.id)).toEqual(chapter);
    expect(await deps.database.campaigns.get(campaign.id)).toEqual(campaign);
  });

  it('supports multiple simultaneously active missions', async () => {
    const first = await seedMission();
    const second = await seedMission(2);

    for (const mission of [first, second]) {
      expect(
        await execute({
          type: 'mission.transition',
          payload: {
            campaignId: campaign.id,
            missionId: mission.id,
            expectedRevision: mission.revision,
            status: 'in-progress',
          },
        }),
      ).toMatchObject({
        ok: true,
        value: { status: 'in-progress' },
      });
    }

    const result = await list();

    if (!result.ok) throw new Error(result.error.message);

    expect(
      result.value.filter((mission) => mission.status === 'in-progress'),
    ).toHaveLength(2);
  });

  it('rolls back chapter reassignment when event recording fails', async () => {
    const first = await seedChapter();
    const second = await seedChapter();
    const created = await createWith({ chapterId: first.id });

    if (!created.ok) throw new Error(created.error.message);

    const original = created.value;
    const eventsBefore = await deps.database.campaignEvents.toArray();

    const append = deps.campaignEvents.append.bind(deps.campaignEvents);

    vi.spyOn(deps.campaignEvents, 'append').mockImplementation(
      async (event) => {
        const written = await append(event);

        if (!written.ok) return written;

        return applicationFailure(
          createApplicationError(
            'PERSISTENCE_ERROR',
            'Synthetic relationship rollback',
          ),
        );
      },
    );

    expect(await editMission(original, { chapterId: second.id })).toMatchObject(
      {
        ok: false,
        error: { code: 'PERSISTENCE_ERROR' },
      },
    );

    expect(await deps.database.missions.get(original.id)).toEqual(original);
    expect(await deps.database.campaignEvents.toArray()).toEqual(eventsBefore);
    expect(await deps.database.chapters.get(first.id)).toEqual(first);
    expect(await deps.database.chapters.get(second.id)).toEqual(second);
  });
});
