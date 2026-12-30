import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';
import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import type { Campaign } from '@domain/campaign';
import type {
  Scene,
  CreateSceneInput,
  UpdateSceneInput,
} from '@domain/narrative/scenes';

import type { Mission } from '@domain/narrative/missions';
import type { SceneCommand } from '@application/commands/scene.commands';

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

function execute(command: SceneCommand) {
  return deps.sceneServices.commands.execute.execute(
    command,
    deps.executionContexts.create(),
  );
}

async function seedScene(position = 1, owner = campaign): Promise<Scene> {
  const result = await execute({
    type: 'scene.create',
    payload: {
      campaignId: owner.id,
      input: {
        title: 'Example scene',
        position,
      },
    },
  });

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function list(owner = campaign) {
  return deps.sceneServices.queries.list.execute(
    {
      type: 'scene.list',
      parameters: { campaignId: owner.id },
    },
    deps.executionContexts.create(),
  );
}

function update(scene: Scene, position: number) {
  return execute({
    type: 'scene.update',
    payload: {
      campaignId: scene.campaignId,
      sceneId: scene.id,
      expectedRevision: scene.revision,
      changes: { position },
    },
  });
}

beforeEach(async () => {
  deps = createDependencies(`scene-commands-${crypto.randomUUID()}`);

  await deps.database.open();

  campaign = await seedCampaign('Example campaign');
  otherCampaign = await seedCampaign('Other campaign');
});

afterEach(async () => {
  vi.restoreAllMocks();
  deps.database.close();
  await deps.database.delete();
});

describe('Scene application services', () => {
  it('supports campaigns without scenes', async () => {
    expect(await list()).toEqual({ ok: true, value: [] });
  });

  it('creates scenes with planned status', async () => {
    const scene = await seedScene(3);

    expect(scene).toMatchObject({
      campaignId: campaign.id,
      position: 3,
      status: 'planned',
      revision: 1,
    });

    expect(await deps.database.scenes.get(scene.id)).toEqual(scene);
  });

  it('records creation events with operation identity', async () => {
    const context = deps.executionContexts.create();

    const result = await deps.sceneServices.commands.execute.execute(
      {
        type: 'scene.create',
        payload: {
          campaignId: campaign.id,
          input: {
            title: 'Opening scene',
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
        type: 'scene.created',
        campaignId: campaign.id,
        operationId: context.operationId,
        payload: expect.objectContaining({
          sceneId: result.value.id,
          title: 'Opening scene',
          position: 1,
          status: 'planned',
          revision: 1,
        }),
      }),
    );
  });

  it('rejects invalid scene details without writing events', async () => {
    const count = await deps.database.campaignEvents.count();

    const result = await execute({
      type: 'scene.create',
      payload: {
        campaignId: campaign.id,
        input: { title: '', position: 0 },
      },
    });

    expect(result.ok).toBe(false);
    expect(await deps.database.scenes.count()).toBe(0);
    expect(await deps.database.campaignEvents.count()).toBe(count);
  });

  it('rejects missing parent campaigns', async () => {
    const result = await execute({
      type: 'scene.create',
      payload: {
        campaignId: deps.ids.generate('campaign'),
        input: {
          title: 'Orphan scene',
          position: 1,
        },
      },
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('supports duplicate scene titles and positions', async () => {
    const first = await seedScene();
    const second = await seedScene();

    expect(first.id).not.toBe(second.id);
    expect(first.title).toBe(second.title);
    expect(first.position).toBe(second.position);
  });

  it('returns scenes in narrative order', async () => {
    const third = await seedScene(3);
    const first = await seedScene(1);
    const second = await seedScene(2);

    expect(await list()).toEqual({
      ok: true,
      value: [first, second, third],
    });
  });

  it('reorders scenes and records changed fields', async () => {
    const first = await seedScene(1);
    const second = await seedScene(2);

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
        type: 'scene.updated',
        payload: expect.objectContaining({
          sceneId: first.id,
          previousRevision: 1,
          revision: 2,
          changedFields: ['position'],
        }),
      }),
    );
  });

  it('rejects stale revisions without additional events', async () => {
    const original = await seedScene();

    expect((await update(original, 2)).ok).toBe(true);

    const count = await deps.database.campaignEvents.count();

    expect(await update(original, 3)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await deps.database.campaignEvents.count()).toBe(count);

    expect(await deps.database.scenes.get(original.id)).toMatchObject({
      position: 2,
      revision: 2,
    });
  });

  it('isolates scene queries by campaign', async () => {
    const first = await seedScene();
    const second = await seedScene(1, otherCampaign);

    expect(await list()).toEqual({
      ok: true,
      value: [first],
    });

    expect(await list(otherCampaign)).toEqual({
      ok: true,
      value: [second],
    });

    const result = await deps.sceneServices.queries.get.execute(
      {
        type: 'scene.get',
        parameters: {
          campaignId: campaign.id,
          sceneId: second.id,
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
    const original = await seedScene(1, otherCampaign);

    const result = await execute({
      type: 'scene.update',
      payload: {
        campaignId: campaign.id,
        sceneId: original.id,
        expectedRevision: original.revision,
        changes: { position: 2 },
      },
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await deps.database.scenes.get(original.id)).toEqual(original);
  });

  it('records lifecycle changes without changing campaign progress', async () => {
    const scene = await seedScene();

    const result = await execute({
      type: 'scene.transition',
      payload: {
        campaignId: campaign.id,
        sceneId: scene.id,
        expectedRevision: scene.revision,
        status: 'resolved',
      },
    });

    expect(result).toMatchObject({
      ok: true,
      value: { status: 'resolved', revision: 2 },
    });

    expect(await deps.database.campaigns.get(campaign.id)).toEqual(campaign);

    expect(await deps.database.campaignEvents.toArray()).toContainEqual(
      expect.objectContaining({
        type: 'scene.status-changed',
        payload: expect.objectContaining({
          sceneId: scene.id,
          previousStatus: 'planned',
          status: 'resolved',
          previousRevision: 1,
          revision: 2,
        }),
      }),
    );
  });

  it('rejects redundant status transitions', async () => {
    const scene = await seedScene();
    const count = await deps.database.campaignEvents.count();

    const result = await execute({
      type: 'scene.transition',
      payload: {
        campaignId: campaign.id,
        sceneId: scene.id,
        expectedRevision: scene.revision,
        status: 'planned',
      },
    });

    expect(result.ok).toBe(false);

    expect(await deps.database.scenes.get(scene.id)).toEqual(scene);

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

    await seedScene();

    expect(await deps.workspaceSelection.getSelectedCampaignId()).toEqual({
      ok: true,
      value: otherCampaign.id,
    });
  });

  it('protects archived campaigns while preserving scene access', async () => {
    const scene = await seedScene();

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
      value: [scene],
    });

    const commands: SceneCommand[] = [
      {
        type: 'scene.create',
        payload: {
          campaignId: campaign.id,
          input: {
            title: 'Blocked scene',
            position: 2,
          },
        },
      },
      {
        type: 'scene.update',
        payload: {
          campaignId: campaign.id,
          sceneId: scene.id,
          expectedRevision: scene.revision,
          changes: { position: 2 },
        },
      },
      {
        type: 'scene.transition',
        payload: {
          campaignId: campaign.id,
          sceneId: scene.id,
          expectedRevision: scene.revision,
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
    expect((await update(scene, 2)).ok).toBe(true);
  });

  it.each(['create', 'update', 'transition'] as const)(
    'rolls back %s when event recording fails',
    async (operation) => {
      const original = await seedScene();

      const recordsBefore = await deps.database.scenes.toArray();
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

      const commands: Record<typeof operation, SceneCommand> = {
        create: {
          type: 'scene.create',
          payload: {
            campaignId: campaign.id,
            input: {
              title: 'Rollback scene',
              position: 2,
            },
          },
        },
        update: {
          type: 'scene.update',
          payload: {
            campaignId: campaign.id,
            sceneId: original.id,
            expectedRevision: original.revision,
            changes: { position: 3 },
          },
        },
        transition: {
          type: 'scene.transition',
          payload: {
            campaignId: campaign.id,
            sceneId: original.id,
            expectedRevision: original.revision,
            status: 'resolved',
          },
        },
      };

      expect((await execute(commands[operation])).ok).toBe(false);

      expect(await deps.database.scenes.toArray()).toEqual(recordsBefore);

      expect(await deps.database.campaignEvents.toArray()).toEqual(
        eventsBefore,
      );
    },
  );
});

async function seedMission(owner = campaign): Promise<Mission> {
  const result = await deps.missionServices.commands.execute.execute(
    {
      type: 'mission.create',
      payload: {
        campaignId: owner.id,
        input: {
          title: 'Parent mission',
          category: 'main',
          origin: 'authored',
          position: 1,
        },
      },
    },
    deps.executionContexts.create(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function createWith(changes: Partial<CreateSceneInput> = {}) {
  return execute({
    type: 'scene.create',
    payload: {
      campaignId: campaign.id,
      input: {
        title: 'Relationship test scene',
        position: 1,
        ...changes,
      },
    },
  });
}

function editScene(scene: Scene, changes: UpdateSceneInput) {
  return execute({
    type: 'scene.update',
    payload: {
      campaignId: scene.campaignId,
      sceneId: scene.id,
      expectedRevision: scene.revision,
      changes,
    },
  });
}

describe('Scene-specific application behavior', () => {
  it('records standalone creation events with a null mission', async () => {
    const result = await createWith({});

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).not.toHaveProperty('missionId');

    expect(await deps.database.campaignEvents.toArray()).toContainEqual(
      expect.objectContaining({
        type: 'scene.created',
        payload: expect.objectContaining({
          sceneId: result.value.id,
          missionId: null,
          location: null,
        }),
      }),
    );
  });

  it('records assigned mission identifiers in creation events', async () => {
    const mission = await seedMission();

    const result = await createWith({
      missionId: mission.id,
    });

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value.missionId).toBe(mission.id);

    expect(await deps.database.campaignEvents.toArray()).toContainEqual(
      expect.objectContaining({
        type: 'scene.created',
        payload: expect.objectContaining({
          sceneId: result.value.id,
          missionId: mission.id,
        }),
      }),
    );
  });

  it('supports assignment, reassignment and explicit removal', async () => {
    const first = await seedMission();
    const second = await seedMission();
    const original = await seedScene();

    let current = original;

    for (const missionId of [first.id, second.id, null]) {
      const result = await editScene(current, { missionId });

      if (!result.ok) throw new Error(result.error.message);

      expect(result.value.id).toBe(original.id);
      expect(result.value.revision).toBe(current.revision + 1);

      current = result.value;

      expect(current.missionId ?? null).toBe(missionId);

      expect(await deps.database.campaignEvents.toArray()).toContainEqual(
        expect.objectContaining({
          type: 'scene.updated',
          payload: expect.objectContaining({
            sceneId: original.id,
            revision: current.revision,
            changedFields: ['missionId'],
          }),
        }),
      );
    }

    expect(current).not.toHaveProperty('missionId');
    expect(current.revision).toBe(4);
    expect(await deps.database.scenes.get(original.id)).toEqual(current);
  });

  it('tracks all scene-specific editable fields', async () => {
    const mission = await seedMission();
    const original = await seedScene();

    const result = await editScene(original, {
      missionId: mission.id,
      location: 'Watson',
      outcome: 'Contract fulfilled.',
    });

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).toMatchObject({
      missionId: mission.id,
      location: 'Watson',
      outcome: 'Contract fulfilled.',
      revision: 2,
    });

    expect(await deps.database.campaignEvents.toArray()).toContainEqual(
      expect.objectContaining({
        type: 'scene.updated',
        payload: expect.objectContaining({
          sceneId: original.id,
          changedFields: ['missionId', 'location', 'outcome'],
        }),
      }),
    );
  });

  it('preserves mission assignments during unrelated edits', async () => {
    const mission = await seedMission();
    const created = await createWith({ missionId: mission.id });

    if (!created.ok) throw new Error(created.error.message);

    expect(
      await editScene(created.value, { outcome: 'Success' }),
    ).toMatchObject({
      ok: true,
      value: {
        missionId: mission.id,
        outcome: 'Success',
      },
    });
  });

  it('rejects missing mission assignments without recording events', async () => {
    const count = await deps.database.campaignEvents.count();

    expect(
      await createWith({
        missionId: deps.ids.generate('mission'),
      }),
    ).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await deps.database.scenes.count()).toBe(0);
    expect(await deps.database.campaignEvents.count()).toBe(count);
  });

  it('rejects foreign mission assignments without recording events', async () => {
    const mission = await seedMission(otherCampaign);
    const count = await deps.database.campaignEvents.count();

    expect(
      await createWith({
        missionId: mission.id,
      }),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await deps.database.scenes.count()).toBe(0);
    expect(await deps.database.campaignEvents.count()).toBe(count);
  });

  it('rejects invalid reassignment atomically', async () => {
    const original = await seedScene();
    const foreign = await seedMission(otherCampaign);
    const eventsBefore = await deps.database.campaignEvents.toArray();

    for (const [missionId, code] of [
      [foreign.id, 'VALIDATION_ERROR'],
      [deps.ids.generate('mission'), 'NOT_FOUND'],
    ] as const) {
      expect(await editScene(original, { missionId })).toMatchObject({
        ok: false,
        error: { code },
      });

      expect(await deps.database.scenes.get(original.id)).toEqual(original);

      expect(await deps.database.campaignEvents.toArray()).toEqual(
        eventsBefore,
      );
    }
  });

  it('does not complete parent missions automatically', async () => {
    const mission = await seedMission();
    const created = await createWith({ missionId: mission.id });

    if (!created.ok) throw new Error(created.error.message);

    expect(
      await execute({
        type: 'scene.transition',
        payload: {
          campaignId: campaign.id,
          sceneId: created.value.id,
          expectedRevision: created.value.revision,
          status: 'resolved',
        },
      }),
    ).toMatchObject({
      ok: true,
      value: { status: 'resolved' },
    });

    expect(await deps.database.missions.get(mission.id)).toEqual(mission);
    expect(await deps.database.campaigns.get(campaign.id)).toEqual(campaign);
  });

  it('supports multiple simultaneously active scenes', async () => {
    const first = await seedScene();
    const second = await seedScene(2);

    for (const scene of [first, second]) {
      expect(
        await execute({
          type: 'scene.transition',
          payload: {
            campaignId: campaign.id,
            sceneId: scene.id,
            expectedRevision: scene.revision,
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
      result.value.filter((scene) => scene.status === 'in-progress'),
    ).toHaveLength(2);
  });

  it('rolls back mission reassignment when event recording fails', async () => {
    const first = await seedMission();
    const second = await seedMission();
    const created = await createWith({ missionId: first.id });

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

    expect(await editScene(original, { missionId: second.id })).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await deps.database.scenes.get(original.id)).toEqual(original);
    expect(await deps.database.campaignEvents.toArray()).toEqual(eventsBefore);
    expect(await deps.database.missions.get(first.id)).toEqual(first);
    expect(await deps.database.missions.get(second.id)).toEqual(second);
  });
});

describe('Scene location management', () => {
  it('sets, changes and clears a location', async () => {
    const original = await seedScene();
    let current = original;
    for (const location of ['Afterlife', 'Watson', null]) {
      const result = await editScene(current, { location });
      if (!result.ok) throw new Error(result.error.message);
      current = result.value;
      expect(current.location ?? null).toBe(location);
    }
    expect(current).not.toHaveProperty('location');
    expect(current.revision).toBe(4);
    expect(await deps.database.scenes.get(original.id)).toEqual(current);
  });
});
