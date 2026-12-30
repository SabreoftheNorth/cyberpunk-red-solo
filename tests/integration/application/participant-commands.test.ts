import 'fake-indexeddb/auto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDependencies } from '@composition/create-dependencies';

import { createCommand } from '@application/commands/command';
import { createQuery } from '@application/queries/query';

import type { ParticipantCommand } from '@application/commands/participant.commands';

import type {
  CampaignParticipant,
  CreateParticipantInput,
} from '@domain/campaign/participants';

import type { CampaignId } from '@domain/shared';

import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

let deps: ReturnType<typeof createDependencies>;
let campaignId: CampaignId;
let otherCampaignId: CampaignId;

async function seedCampaign(): Promise<CampaignId> {
  const result = await deps.campaignServices.commands.create.execute(
    createCommand('campaign.create', {
      name: 'Example campaign',
      approach: 'hybrid' as const,
    }),
    deps.executionContexts.create(),
  );

  if (!result.ok) throw new Error(result.error.message);

  return result.value.id;
}

function execute(command: ParticipantCommand) {
  return deps.participantServices.commands.execute.execute(
    command,
    deps.executionContexts.create(),
  );
}

function create(
  owner = campaignId,
  input: Partial<CreateParticipantInput> = {},
) {
  return execute(
    createCommand('participant.create', {
      campaignId: owner,
      input: {
        name: 'Example participant',
        participationType: 'protagonist',
        ...input,
      },
    }),
  );
}

async function seedParticipant(
  owner = campaignId,
): Promise<CampaignParticipant> {
  const result = await create(owner);

  if (!result.ok) throw new Error(result.error.message);

  return result.value;
}

function list(owner = campaignId) {
  return deps.participantServices.queries.list.execute(
    createQuery('participant.list', {
      campaignId: owner,
    }),
    deps.executionContexts.create(),
  );
}

async function events(owner = campaignId) {
  const result = await deps.campaignEvents.listByCampaign(owner);

  if (!result.ok) throw new Error(result.error.message);

  return result.value.filter((event) => event.type.startsWith('participant.'));
}

async function archive(owner = campaignId) {
  const result = await deps.campaignServices.commands.lifecycle.execute(
    createCommand('campaign.archive', {
      campaignId: owner,
      expectedRevision: 1,
    }),
    deps.executionContexts.create(),
  );

  if (!result.ok) throw new Error(result.error.message);
}

beforeEach(async () => {
  deps = createDependencies(`participant-application-${crypto.randomUUID()}`);

  await deps.database.open();

  campaignId = await seedCampaign();
  otherCampaignId = await seedCampaign();
});

afterEach(async () => {
  vi.restoreAllMocks();
  deps.database.close();
  await deps.database.delete();
});

describe('Participant application commands', () => {
  it('creates participants through application services', async () => {
    const result = await create();

    expect(result).toMatchObject({
      ok: true,
      value: {
        campaignId,
        name: 'Example participant',
        participationType: 'protagonist',
        status: 'active' as const,
        revision: 1,
      },
    });

    expect(await deps.database.participants.count()).toBe(1);
  });

  it('records creation with the correct execution context', async () => {
    const context = deps.executionContexts.create();

    const result = await deps.participantServices.commands.execute.execute(
      createCommand('participant.create', {
        campaignId,
        input: {
          name: 'Example participant',
          participationType: 'crew-member',
        },
      }),
      context,
    );

    if (!result.ok) throw new Error(result.error.message);

    expect(await events()).toMatchObject([
      {
        type: 'participant.created',
        campaignId,
        operationId: context.operationId,
        schemaVersion: 1,
        payload: {
          participantId: result.value.id,
          name: result.value.name,
          participationType: 'crew-member',
          status: 'active' as const,
          revision: 1,
        },
      },
    ]);
  });

  it('supports multiple protagonists and companions', async () => {
    expect((await create()).ok).toBe(true);
    expect((await create()).ok).toBe(true);

    expect(
      (
        await create(campaignId, {
          participationType: 'companion',
        })
      ).ok,
    ).toBe(true);

    const result = await list();

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).toHaveLength(3);
  });

  it('rejects invalid participant details without recording events', async () => {
    expect(await create(campaignId, { name: '' })).toMatchObject({
      ok: false,
      error: { code: 'DOMAIN_ERROR' },
    });

    expect(await deps.database.participants.count()).toBe(0);
    expect(await events()).toHaveLength(0);
  });

  it('rejects creation under nonexistent campaigns', async () => {
    expect(await create(deps.ids.generate('campaign'))).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await deps.database.participants.count()).toBe(0);
  });

  it('updates participant details and records changed fields', async () => {
    const original = await seedParticipant();

    const result = await execute(
      createCommand('participant.update', {
        campaignId,
        participantId: original.id,
        expectedRevision: 1,
        changes: {
          name: 'Updated participant',
          alias: 'Example alias',
        },
      }),
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        id: original.id,
        campaignId,
        name: 'Updated participant',
        alias: 'Example alias',
        revision: 2,
      },
    });

    const updated = (await events()).find(
      (event) => event.type === 'participant.updated',
    );

    expect(updated).toMatchObject({
      payload: {
        participantId: original.id,
        previousRevision: 1,
        revision: 2,
        changedFields: ['name', 'alias'],
      },
    });
  });

  it('clears optional fields through update commands', async () => {
    const created = await create(campaignId, {
      alias: 'Alias',
      role: 'Tech',
    });

    if (!created.ok) throw new Error(created.error.message);

    const result = await execute(
      createCommand('participant.update', {
        campaignId,
        participantId: created.value.id,
        expectedRevision: 1,
        changes: {
          alias: null,
          role: null,
        },
      }),
    );

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).not.toHaveProperty('alias');
    expect(result.value).not.toHaveProperty('role');
  });

  it('rejects stale revisions without appending events', async () => {
    const original = await seedParticipant();

    const command = createCommand('participant.update', {
      campaignId,
      participantId: original.id,
      expectedRevision: 1,
      changes: { name: 'Updated participant' },
    });

    expect((await execute(command)).ok).toBe(true);

    expect(await execute(command)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await events()).toHaveLength(2);
  });

  it.each([0, -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER])(
    'rejects invalid expected revision %s',
    async (expectedRevision) => {
      const original = await seedParticipant();

      expect(
        await execute(
          createCommand('participant.update', {
            campaignId,
            participantId: original.id,
            expectedRevision,
            changes: { name: 'Invalid update' },
          }),
        ),
      ).toMatchObject({
        ok: false,
        error: { code: 'VALIDATION_ERROR' },
      });

      expect(await events()).toHaveLength(1);
    },
  );

  it('rejects cross-campaign updates', async () => {
    const original = await seedParticipant();

    expect(
      await execute(
        createCommand('participant.update', {
          campaignId: otherCampaignId,
          participantId: original.id,
          expectedRevision: 1,
          changes: { name: 'Cross-campaign update' },
        }),
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await events(otherCampaignId)).toHaveLength(0);
    expect(await databaseRecord(original)).toEqual(original);
  });

  it('changes participant status and records the transition', async () => {
    const original = await seedParticipant();

    const result = await execute(
      createCommand('participant.transition', {
        campaignId,
        participantId: original.id,
        expectedRevision: 1,
        status: 'retired' as const,
      }),
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        id: original.id,
        status: 'retired' as const,
        revision: 2,
      },
    });

    const event = (await events()).find(
      (record) => record.type === 'participant.status-changed',
    );

    expect(event).toMatchObject({
      payload: {
        participantId: original.id,
        previousStatus: 'active',
        status: 'retired' as const,
        previousRevision: 1,
        revision: 2,
      },
    });
  });

  it('rejects redundant status transitions', async () => {
    const original = await seedParticipant();

    expect(
      await execute(
        createCommand('participant.transition', {
          campaignId,
          participantId: original.id,
          expectedRevision: 1,
          status: 'active' as const,
        }),
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'DOMAIN_ERROR' },
    });

    expect(await events()).toHaveLength(1);
  });

  it('rejects stale status transitions', async () => {
    const original = await seedParticipant();

    const command = createCommand('participant.transition', {
      campaignId,
      participantId: original.id,
      expectedRevision: 1,
      status: 'inactive' as const,
    });

    expect((await execute(command)).ok).toBe(true);

    expect(await execute(command)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });

    expect(await events()).toHaveLength(2);
  });

  it('rejects cross-campaign status transitions', async () => {
    const original = await seedParticipant();

    expect(
      await execute(
        createCommand('participant.transition', {
          campaignId: otherCampaignId,
          participantId: original.id,
          expectedRevision: 1,
          status: 'retired' as const,
        }),
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });

    expect(await databaseRecord(original)).toEqual(original);
  });

  it('protects archived campaigns from participant mutations', async () => {
    const original = await seedParticipant();

    await archive();

    const results = [
      await create(),
      await execute(
        createCommand('participant.update', {
          campaignId,
          participantId: original.id,
          expectedRevision: 1,
          changes: { name: 'Blocked update' },
        }),
      ),
      await execute(
        createCommand('participant.transition', {
          campaignId,
          participantId: original.id,
          expectedRevision: 1,
          status: 'inactive' as const,
        }),
      ),
    ];

    for (const result of results) {
      expect(result).toMatchObject({
        ok: false,
        error: { code: 'CONFLICT' },
      });
    }

    expect(await databaseRecord(original)).toEqual(original);
    expect(await events()).toHaveLength(1);
  });

  it('permits participant mutations after campaign restoration', async () => {
    await archive();

    const restored = await deps.campaignServices.commands.lifecycle.execute(
      createCommand('campaign.restore', {
        campaignId,
        expectedRevision: 2,
      }),
      deps.executionContexts.create(),
    );

    expect(restored.ok).toBe(true);
    expect((await create()).ok).toBe(true);
  });

  it('rolls back creation when event recording fails', async () => {
    failEventRecording();

    expect(await create()).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await deps.database.participants.count()).toBe(0);
    expect(await events()).toHaveLength(0);
  });

  it('rolls back updates when event recording fails', async () => {
    const original = await seedParticipant();

    failEventRecording();

    expect(
      await execute(
        createCommand('participant.update', {
          campaignId,
          participantId: original.id,
          expectedRevision: 1,
          changes: { name: 'Rolled back update' },
        }),
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await databaseRecord(original)).toEqual(original);
    expect(await events()).toHaveLength(1);
  });

  it('rolls back transitions when event recording fails', async () => {
    const original = await seedParticipant();

    failEventRecording();

    expect(
      await execute(
        createCommand('participant.transition', {
          campaignId,
          participantId: original.id,
          expectedRevision: 1,
          status: 'retired' as const,
        }),
      ),
    ).toMatchObject({
      ok: false,
      error: { code: 'PERSISTENCE_ERROR' },
    });

    expect(await databaseRecord(original)).toEqual(original);
    expect(await events()).toHaveLength(1);
  });
});

function databaseRecord(participant: CampaignParticipant) {
  return deps.database.participants.get(participant.id);
}

function failEventRecording() {
  vi.spyOn(deps.campaignEvents, 'append').mockResolvedValueOnce(
    applicationFailure(
      createApplicationError(
        'PERSISTENCE_ERROR',
        'Simulated event recording failure.',
      ),
    ),
  );
}

describe('Participant application queries', () => {
  it('returns an empty participant list', async () => {
    expect(await list()).toEqual({
      ok: true,
      value: [],
    });
  });

  it('isolates participant lists by campaign', async () => {
    const first = await seedParticipant();
    const second = await seedParticipant(otherCampaignId);

    expect(await list()).toEqual({
      ok: true,
      value: [first],
    });

    expect(await list(otherCampaignId)).toEqual({
      ok: true,
      value: [second],
    });
  });

  it('retrieves participants by campaign and participant ID', async () => {
    const original = await seedParticipant();

    const result = await deps.participantServices.queries.get.execute(
      createQuery('participant.get', {
        campaignId,
        participantId: original.id,
      }),
      deps.executionContexts.create(),
    );

    expect(result).toEqual({
      ok: true,
      value: original,
    });
  });

  it('rejects cross-campaign retrieval', async () => {
    const original = await seedParticipant();

    const result = await deps.participantServices.queries.get.execute(
      createQuery('participant.get', {
        campaignId: otherCampaignId,
        participantId: original.id,
      }),
      deps.executionContexts.create(),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('preserves participant visibility in archived campaigns', async () => {
    const original = await seedParticipant();

    await archive();

    expect(await list()).toEqual({
      ok: true,
      value: [original],
    });
  });

  it('rejects queries for nonexistent campaigns', async () => {
    expect(await list(deps.ids.generate('campaign'))).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });
});
