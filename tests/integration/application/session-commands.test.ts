import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';
import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import type { Campaign } from '@domain/campaign';
import type { Session } from '@domain/narrative/sessions';

import type { SessionCommand } from '@application/commands/session.commands';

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

function execute(command: SessionCommand) {
  return deps.sessionServices.commands.execute.execute(
    command,
    deps.executionContexts.create(),
  );
}

async function seedSession(number = 1, owner = campaign): Promise<Session> {
  const result = await execute({
    type: 'session.create',
    payload: {
      campaignId: owner.id,
      input: {
        title: 'Example session',
        number,
      },
    },
  });

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function list(owner = campaign) {
  return deps.sessionServices.queries.list.execute(
    {
      type: 'session.list',
      parameters: { campaignId: owner.id },
    },
    deps.executionContexts.create(),
  );
}

function update(session: Session, number: number) {
  return execute({
    type: 'session.update',
    payload: {
      campaignId: session.campaignId,
      sessionId: session.id,
      expectedRevision: session.revision,
      changes: { number },
    },
  });
}

beforeEach(async () => {
  deps = createDependencies(`session-commands-${crypto.randomUUID()}`);

  await deps.database.open();

  campaign = await seedCampaign('Example campaign');
  otherCampaign = await seedCampaign('Other campaign');
});

afterEach(async () => {
  vi.restoreAllMocks();
  deps.database.close();
  await deps.database.delete();
});

describe('Session application services', () => {
  it('supports campaigns without sessions', async () => {
    expect(await list()).toEqual({ ok: true, value: [] });
  });

  it('creates sessions with planned status', async () => {
    const session = await seedSession(3);

    expect(session).toMatchObject({
      campaignId: campaign.id,
      number: 3,
      status: 'planned',
      revision: 1,
    });

    expect(await deps.database.sessions.get(session.id)).toEqual(session);
  });

  it('records creation events with operation identity', async () => {
    const context = deps.executionContexts.create();

    const result = await deps.sessionServices.commands.execute.execute(
      {
        type: 'session.create',
        payload: {
          campaignId: campaign.id,
          input: {
            title: 'Opening session',
            number: 1,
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
        type: 'session.created',
        campaignId: campaign.id,
        operationId: context.operationId,
        payload: expect.objectContaining({
          sessionId: result.value.id,
          title: 'Opening session',
          number: 1,
          status: 'planned',
          revision: 1,
        }),
      }),
    );
  });

  it('rejects invalid session details without writing events', async () => {
    const count = await deps.database.campaignEvents.count();

    const result = await execute({
      type: 'session.create',
      payload: {
        campaignId: campaign.id,
        input: { title: '', number: 0 },
      },
    });

    expect(result.ok).toBe(false);
    expect(await deps.database.sessions.count()).toBe(0);
    expect(await deps.database.campaignEvents.count()).toBe(count);
  });

  it('rejects missing parent campaigns', async () => {
    const result = await execute({
      type: 'session.create',
      payload: {
        campaignId: deps.ids.generate('campaign'),
        input: {
          title: 'Orphan session',
          number: 1,
        },
      },
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('supports duplicate session titles with distinct numbers', async () => {
    const first = await seedSession();
    const second = await seedSession(2);

    expect(first.id).not.toBe(second.id);
    expect(first.title).toBe(second.title);
    expect(first.number).not.toBe(second.number);
  });

  it('returns sessions in narrative order', async () => {
    const third = await seedSession(3);
    const first = await seedSession(1);
    const second = await seedSession(2);

    expect(await list()).toEqual({
      ok: true,
      value: [first, second, third],
    });
  });

  it('reorders sessions and records changed fields', async () => {
    const first = await seedSession(1);
    const second = await seedSession(2);

    const result = await update(first, 3);

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).toMatchObject({
      id: first.id,
      number: 3,
      revision: 2,
    });

    expect(await list()).toEqual({
      ok: true,
      value: [second, result.value],
    });

    const events = await deps.database.campaignEvents.toArray();

    expect(events).toContainEqual(
      expect.objectContaining({
        type: 'session.updated',
        payload: expect.objectContaining({
          sessionId: first.id,
          previousRevision: 1,
          revision: 2,
          changedFields: ['number'],
        }),
      }),
    );
  });

  it('rejects stale revisions without additional events', async () => {
    const original = await seedSession();

    expect((await update(original, 2)).ok).toBe(true);

    const count = await deps.database.campaignEvents.count();

    expect(await update(original, 3)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await deps.database.campaignEvents.count()).toBe(count);

    expect(await deps.database.sessions.get(original.id)).toMatchObject({
      number: 2,
      revision: 2,
    });
  });

  it('isolates session queries by campaign', async () => {
    const first = await seedSession();
    const second = await seedSession(1, otherCampaign);

    expect(await list()).toEqual({
      ok: true,
      value: [first],
    });

    expect(await list(otherCampaign)).toEqual({
      ok: true,
      value: [second],
    });

    const result = await deps.sessionServices.queries.get.execute(
      {
        type: 'session.get',
        parameters: {
          campaignId: campaign.id,
          sessionId: second.id,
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
    const original = await seedSession(1, otherCampaign);

    const result = await execute({
      type: 'session.update',
      payload: {
        campaignId: campaign.id,
        sessionId: original.id,
        expectedRevision: original.revision,
        changes: { number: 2 },
      },
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await deps.database.sessions.get(original.id)).toEqual(original);
  });

  it('records lifecycle changes without changing campaign progress', async () => {
    const session = await seedSession();

    const result = await execute({
      type: 'session.transition',
      payload: {
        campaignId: campaign.id,
        sessionId: session.id,
        expectedRevision: session.revision,
        status: 'in-progress',
      },
    });

    expect(result).toMatchObject({
      ok: true,
      value: { status: 'in-progress', revision: 2 },
    });

    expect(await deps.database.campaigns.get(campaign.id)).toEqual(campaign);

    expect(await deps.database.campaignEvents.toArray()).toContainEqual(
      expect.objectContaining({
        type: 'session.status-changed',
        payload: expect.objectContaining({
          sessionId: session.id,
          previousStatus: 'planned',
          status: 'in-progress',
          previousRevision: 1,
          revision: 2,
        }),
      }),
    );
  });

  it('rejects redundant status transitions', async () => {
    const session = await seedSession();
    const count = await deps.database.campaignEvents.count();

    const result = await execute({
      type: 'session.transition',
      payload: {
        campaignId: campaign.id,
        sessionId: session.id,
        expectedRevision: session.revision,
        status: 'planned',
      },
    });

    expect(result.ok).toBe(false);

    expect(await deps.database.sessions.get(session.id)).toEqual(session);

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

    await seedSession();

    expect(await deps.workspaceSelection.getSelectedCampaignId()).toEqual({
      ok: true,
      value: otherCampaign.id,
    });
  });

  it('protects archived campaigns while preserving session access', async () => {
    const session = await seedSession();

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
      value: [session],
    });

    const commands: SessionCommand[] = [
      {
        type: 'session.create',
        payload: {
          campaignId: campaign.id,
          input: {
            title: 'Blocked session',
            number: 2,
          },
        },
      },
      {
        type: 'session.update',
        payload: {
          campaignId: campaign.id,
          sessionId: session.id,
          expectedRevision: session.revision,
          changes: { number: 2 },
        },
      },
      {
        type: 'session.transition',
        payload: {
          campaignId: campaign.id,
          sessionId: session.id,
          expectedRevision: session.revision,
          status: 'cancelled',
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
    expect((await update(session, 2)).ok).toBe(true);
  });

  it.each(['create', 'update', 'transition'] as const)(
    'rolls back %s when event recording fails',
    async (operation) => {
      const original = await seedSession();

      const recordsBefore = await deps.database.sessions.toArray();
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

      const commands: Record<typeof operation, SessionCommand> = {
        create: {
          type: 'session.create',
          payload: {
            campaignId: campaign.id,
            input: {
              title: 'Rollback session',
              number: 2,
            },
          },
        },
        update: {
          type: 'session.update',
          payload: {
            campaignId: campaign.id,
            sessionId: original.id,
            expectedRevision: original.revision,
            changes: { number: 3 },
          },
        },
        transition: {
          type: 'session.transition',
          payload: {
            campaignId: campaign.id,
            sessionId: original.id,
            expectedRevision: original.revision,
            status: 'in-progress',
          },
        },
      };

      expect((await execute(commands[operation])).ok).toBe(false);

      expect(await deps.database.sessions.toArray()).toEqual(recordsBefore);

      expect(await deps.database.campaignEvents.toArray()).toEqual(
        eventsBefore,
      );
    },
  );
});

it('enforces active session exclusivity and supports pause and resume', async () => {
  const first = await seedSession(1);
  const second = await seedSession(2);
  const transition = (session: Session, status: Session['status']) =>
    execute({
      type: 'session.transition',
      payload: {
        campaignId: campaign.id,
        sessionId: session.id,
        expectedRevision: session.revision,
        status,
      },
    });
  const active = () =>
    deps.sessionServices.queries.getActive.execute(
      { type: 'session.get-active', parameters: { campaignId: campaign.id } },
      deps.executionContexts.create(),
    );
  expect(await active()).toEqual({ ok: true, value: null });
  const started = await transition(first, 'in-progress');
  if (!started.ok) throw new Error(started.error.message);
  expect(await active()).toEqual(started);
  expect(await transition(second, 'in-progress')).toMatchObject({
    ok: false,
    error: { code: 'CONFLICT' },
  });
  const paused = await transition(started.value, 'paused');
  if (!paused.ok) throw new Error(paused.error.message);
  expect(await active()).toEqual({ ok: true, value: null });
  const resumed = await transition(paused.value, 'in-progress');
  if (!resumed.ok) throw new Error(resumed.error.message);
  expect(resumed.value.startedAt).toBe(started.value.startedAt);
  expect(await transition(resumed.value, 'ended')).toMatchObject({
    ok: true,
    value: { status: 'ended' },
  });
  expect(await active()).toEqual({ ok: true, value: null });
});
it('rejects duplicate numbers without events', async () => {
  await seedSession();
  const count = await deps.database.campaignEvents.count();
  expect(
    await execute({
      type: 'session.create',
      payload: {
        campaignId: campaign.id,
        input: { title: 'Duplicate', number: 1 },
      },
    }),
  ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });
  expect(await deps.database.campaignEvents.count()).toBe(count);
});
it('tracks association changes by value and preserves linked scenes', async () => {
  const linked = await deps.sceneServices.commands.execute.execute(
    {
      type: 'scene.create',
      payload: {
        campaignId: campaign.id,
        input: { title: 'Linked', position: 1 },
      },
    },
    deps.executionContexts.create(),
  );
  if (!linked.ok) throw new Error(linked.error.message);
  const original = await seedSession();
  const edit = (
    session: Session,
    sceneIds: readonly (typeof linked.value.id)[],
  ) =>
    execute({
      type: 'session.update',
      payload: {
        campaignId: campaign.id,
        sessionId: session.id,
        expectedRevision: session.revision,
        changes: { sceneIds },
      },
    });
  const changed = await edit(original, [linked.value.id]);
  if (!changed.ok) throw new Error(changed.error.message);
  const unchanged = await edit(changed.value, [linked.value.id]);
  if (!unchanged.ok) throw new Error(unchanged.error.message);
  const events = await deps.database.campaignEvents.toArray();
  expect(events).toContainEqual(
    expect.objectContaining({
      type: 'session.updated',
      payload: expect.objectContaining({
        sessionId: original.id,
        revision: 2,
        changedFields: ['sceneIds'],
      }),
    }),
  );
  expect(events).toContainEqual(
    expect.objectContaining({
      type: 'session.updated',
      payload: expect.objectContaining({
        sessionId: original.id,
        revision: 3,
        changedFields: [],
      }),
    }),
  );
  expect(await deps.database.scenes.get(linked.value.id)).toEqual(linked.value);
});
