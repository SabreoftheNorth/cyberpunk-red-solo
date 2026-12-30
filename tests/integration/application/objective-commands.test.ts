import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';
import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import type { Campaign } from '@domain/campaign';
import type {
  Objective,
  CreateObjectiveInput,
  UpdateObjectiveInput,
} from '@domain/narrative/objectives';

import type { Mission } from '@domain/narrative/missions';
import type { ObjectiveCommand } from '@application/commands/objective.commands';

let deps: ReturnType<typeof createDependencies>;
let campaign: Campaign;
let otherCampaign: Campaign;
let parentMission: Mission;
let foreignMission: Mission;

async function seedParent(owner: Campaign): Promise<Mission> {
  const result = await deps.missionServices.commands.execute.execute(
    {
      type: 'mission.create',
      payload: {
        campaignId: owner.id,
        input: {
          title: 'Parent mission',
          position: 1,
          category: 'main',
          origin: 'authored',
        },
      },
    },
    deps.executionContexts.create(),
  );

  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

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

function execute(command: ObjectiveCommand) {
  return deps.objectiveServices.commands.execute.execute(
    command,
    deps.executionContexts.create(),
  );
}

async function seedObjective(
  position = 1,
  owner = campaign,
): Promise<Objective> {
  const result = await execute({
    type: 'objective.create',
    payload: {
      campaignId: owner.id,
      input: {
        missionId:
          owner.id === campaign.id ? parentMission.id : foreignMission.id,
        title: 'Example objective',
        position,
      },
    },
  });

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function list(owner = campaign) {
  return deps.objectiveServices.queries.list.execute(
    {
      type: 'objective.list',
      parameters: { campaignId: owner.id },
    },
    deps.executionContexts.create(),
  );
}

function update(objective: Objective, position: number) {
  return execute({
    type: 'objective.update',
    payload: {
      campaignId: objective.campaignId,
      objectiveId: objective.id,
      expectedRevision: objective.revision,
      changes: { position },
    },
  });
}

beforeEach(async () => {
  deps = createDependencies(`objective-commands-${crypto.randomUUID()}`);

  await deps.database.open();

  campaign = await seedCampaign('Example campaign');
  otherCampaign = await seedCampaign('Other campaign');
  parentMission = await seedParent(campaign);
  foreignMission = await seedParent(otherCampaign);
});

afterEach(async () => {
  vi.restoreAllMocks();
  deps.database.close();
  await deps.database.delete();
});

describe('Objective application services', () => {
  it('supports campaigns without objectives', async () => {
    expect(await list()).toEqual({ ok: true, value: [] });
  });

  it('creates objectives with planned status', async () => {
    const objective = await seedObjective(3);

    expect(objective).toMatchObject({
      campaignId: campaign.id,
      position: 3,
      status: 'pending',
      revision: 1,
    });

    expect(await deps.database.objectives.get(objective.id)).toEqual(objective);
  });

  it('records creation events with operation identity', async () => {
    const context = deps.executionContexts.create();

    const result = await deps.objectiveServices.commands.execute.execute(
      {
        type: 'objective.create',
        payload: {
          campaignId: campaign.id,
          input: {
            missionId: parentMission.id,
            title: 'Opening objective',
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
        type: 'objective.created',
        campaignId: campaign.id,
        operationId: context.operationId,
        payload: expect.objectContaining({
          objectiveId: result.value.id,
          title: 'Opening objective',
          position: 1,
          status: 'pending',
          revision: 1,
        }),
      }),
    );
  });

  it('rejects invalid objective details without writing events', async () => {
    const count = await deps.database.campaignEvents.count();

    const result = await execute({
      type: 'objective.create',
      payload: {
        campaignId: campaign.id,
        input: { missionId: parentMission.id, title: '', position: 0 },
      },
    });

    expect(result.ok).toBe(false);
    expect(await deps.database.objectives.count()).toBe(0);
    expect(await deps.database.campaignEvents.count()).toBe(count);
  });

  it('rejects missing parent campaigns', async () => {
    const result = await execute({
      type: 'objective.create',
      payload: {
        campaignId: deps.ids.generate('campaign'),
        input: {
          missionId: parentMission.id,
          title: 'Orphan objective',
          position: 1,
        },
      },
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('supports duplicate objective titles and positions', async () => {
    const first = await seedObjective();
    const second = await seedObjective();

    expect(first.id).not.toBe(second.id);
    expect(first.title).toBe(second.title);
    expect(first.position).toBe(second.position);
  });

  it('returns objectives in narrative order', async () => {
    const third = await seedObjective(3);
    const first = await seedObjective(1);
    const second = await seedObjective(2);

    expect(await list()).toEqual({
      ok: true,
      value: [first, second, third],
    });
  });

  it('reorders objectives and records changed fields', async () => {
    const first = await seedObjective(1);
    const second = await seedObjective(2);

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
        type: 'objective.updated',
        payload: expect.objectContaining({
          objectiveId: first.id,
          previousRevision: 1,
          revision: 2,
          changedFields: ['position'],
        }),
      }),
    );
  });

  it('rejects stale revisions without additional events', async () => {
    const original = await seedObjective();

    expect((await update(original, 2)).ok).toBe(true);

    const count = await deps.database.campaignEvents.count();

    expect(await update(original, 3)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await deps.database.campaignEvents.count()).toBe(count);

    expect(await deps.database.objectives.get(original.id)).toMatchObject({
      position: 2,
      revision: 2,
    });
  });

  it('isolates objective queries by campaign', async () => {
    const first = await seedObjective();
    const second = await seedObjective(1, otherCampaign);

    expect(await list()).toEqual({
      ok: true,
      value: [first],
    });

    expect(await list(otherCampaign)).toEqual({
      ok: true,
      value: [second],
    });

    const result = await deps.objectiveServices.queries.get.execute(
      {
        type: 'objective.get',
        parameters: {
          campaignId: campaign.id,
          objectiveId: second.id,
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
    const original = await seedObjective(1, otherCampaign);

    const result = await execute({
      type: 'objective.update',
      payload: {
        campaignId: campaign.id,
        objectiveId: original.id,
        expectedRevision: original.revision,
        changes: { position: 2 },
      },
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await deps.database.objectives.get(original.id)).toEqual(original);
  });

  it('records lifecycle changes without changing campaign progress', async () => {
    const objective = await seedObjective();

    const result = await execute({
      type: 'objective.transition',
      payload: {
        campaignId: campaign.id,
        objectiveId: objective.id,
        expectedRevision: objective.revision,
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
        type: 'objective.status-changed',
        payload: expect.objectContaining({
          objectiveId: objective.id,
          previousStatus: 'pending',
          status: 'completed',
          previousRevision: 1,
          revision: 2,
        }),
      }),
    );
  });

  it('rejects redundant status transitions', async () => {
    const objective = await seedObjective();
    const count = await deps.database.campaignEvents.count();

    const result = await execute({
      type: 'objective.transition',
      payload: {
        campaignId: campaign.id,
        objectiveId: objective.id,
        expectedRevision: objective.revision,
        status: 'pending',
      },
    });

    expect(result.ok).toBe(false);

    expect(await deps.database.objectives.get(objective.id)).toEqual(objective);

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

    await seedObjective();

    expect(await deps.workspaceSelection.getSelectedCampaignId()).toEqual({
      ok: true,
      value: otherCampaign.id,
    });
  });

  it('protects archived campaigns while preserving objective access', async () => {
    const objective = await seedObjective();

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
      value: [objective],
    });

    const commands: ObjectiveCommand[] = [
      {
        type: 'objective.create',
        payload: {
          campaignId: campaign.id,
          input: {
            missionId: parentMission.id,
            title: 'Blocked objective',
            position: 2,
          },
        },
      },
      {
        type: 'objective.update',
        payload: {
          campaignId: campaign.id,
          objectiveId: objective.id,
          expectedRevision: objective.revision,
          changes: { position: 2 },
        },
      },
      {
        type: 'objective.transition',
        payload: {
          campaignId: campaign.id,
          objectiveId: objective.id,
          expectedRevision: objective.revision,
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
    expect((await update(objective, 2)).ok).toBe(true);
  });

  it.each(['create', 'update', 'transition'] as const)(
    'rolls back %s when event recording fails',
    async (operation) => {
      const original = await seedObjective();

      const recordsBefore = await deps.database.objectives.toArray();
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

      const commands: Record<typeof operation, ObjectiveCommand> = {
        create: {
          type: 'objective.create',
          payload: {
            campaignId: campaign.id,
            input: {
              missionId: parentMission.id,
              title: 'Rollback objective',
              position: 2,
            },
          },
        },
        update: {
          type: 'objective.update',
          payload: {
            campaignId: campaign.id,
            objectiveId: original.id,
            expectedRevision: original.revision,
            changes: { position: 3 },
          },
        },
        transition: {
          type: 'objective.transition',
          payload: {
            campaignId: campaign.id,
            objectiveId: original.id,
            expectedRevision: original.revision,
            status: 'completed',
          },
        },
      };

      expect((await execute(commands[operation])).ok).toBe(false);

      expect(await deps.database.objectives.toArray()).toEqual(recordsBefore);

      expect(await deps.database.campaignEvents.toArray()).toEqual(
        eventsBefore,
      );
    },
  );
});

function createWith(changes: Partial<CreateObjectiveInput> = {}) {
  return execute({
    type: 'objective.create',
    payload: {
      campaignId: campaign.id,
      input: {
        missionId: parentMission.id,
        title: 'Relationship test objective',
        position: 1,
        ...changes,
      },
    },
  });
}

function editObjective(objective: Objective, changes: UpdateObjectiveInput) {
  return execute({
    type: 'objective.update',
    payload: {
      campaignId: objective.campaignId,
      objectiveId: objective.id,
      expectedRevision: objective.revision,
      changes,
    },
  });
}

describe('Objective-specific application behavior', () => {
  it.each([true, false])(
    'records mission ownership and required=%s in creation events',
    async (required) => {
      const result = await createWith({ required });
      if (!result.ok) throw new Error(result.error.message);

      expect(result.value).toMatchObject({
        missionId: parentMission.id,
        required,
      });

      expect(await deps.database.campaignEvents.toArray()).toContainEqual(
        expect.objectContaining({
          type: 'objective.created',
          payload: expect.objectContaining({
            objectiveId: result.value.id,
            missionId: parentMission.id,
            required,
          }),
        }),
      );
    },
  );

  it('tracks objective-specific editable fields', async () => {
    const original = await seedObjective();

    const result = await editObjective(original, {
      required: false,
      outcome: 'Objective resolved.',
    });

    expect(result).toMatchObject({
      ok: true,
      value: {
        missionId: parentMission.id,
        required: false,
        outcome: 'Objective resolved.',
        revision: 2,
      },
    });

    expect(await deps.database.campaignEvents.toArray()).toContainEqual(
      expect.objectContaining({
        type: 'objective.updated',
        payload: expect.objectContaining({
          objectiveId: original.id,
          changedFields: ['required', 'outcome'],
        }),
      }),
    );
  });

  it('rejects missing parent missions without recording events', async () => {
    const count = await deps.database.campaignEvents.count();

    expect(
      await createWith({
        missionId: deps.ids.generate('mission'),
      }),
    ).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await deps.database.objectives.count()).toBe(0);
    expect(await deps.database.campaignEvents.count()).toBe(count);
  });

  it('rejects foreign parent missions without recording events', async () => {
    const count = await deps.database.campaignEvents.count();

    expect(
      await createWith({
        missionId: foreignMission.id,
      }),
    ).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });

    expect(await deps.database.objectives.count()).toBe(0);
    expect(await deps.database.campaignEvents.count()).toBe(count);
  });

  it('preserves parent mission ownership during edits', async () => {
    const original = await seedObjective();

    expect(
      await editObjective(original, {
        outcome: 'Success',
      }),
    ).toMatchObject({
      ok: true,
      value: {
        missionId: parentMission.id,
        outcome: 'Success',
      },
    });
  });

  it('does not complete parent missions automatically', async () => {
    const original = await seedObjective();

    expect(
      await execute({
        type: 'objective.transition',
        payload: {
          campaignId: campaign.id,
          objectiveId: original.id,
          expectedRevision: original.revision,
          status: 'completed',
        },
      }),
    ).toMatchObject({
      ok: true,
      value: { status: 'completed' },
    });

    expect(await deps.database.missions.get(parentMission.id)).toEqual(
      parentMission,
    );

    expect(await deps.database.campaigns.get(campaign.id)).toEqual(campaign);
  });

  it('supports objectives in multiple missions', async () => {
    const secondParent = await seedParent(campaign);

    const first = await createWith();
    const second = await createWith({
      missionId: secondParent.id,
    });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);

    const result = await list();
    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).toHaveLength(2);
    expect(new Set(result.value.map((item) => item.missionId))).toEqual(
      new Set([parentMission.id, secondParent.id]),
    );
  });

  it('supports successful campaign-scoped retrieval', async () => {
    const original = await seedObjective();

    expect(
      await deps.objectiveServices.queries.get.execute(
        {
          type: 'objective.get',
          parameters: {
            campaignId: campaign.id,
            objectiveId: original.id,
          },
        },
        deps.executionContexts.create(),
      ),
    ).toEqual({
      ok: true,
      value: original,
    });
  });
});
