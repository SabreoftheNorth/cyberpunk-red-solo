import { registerVersion1 } from '@infrastructure/persistence/migrations/version-1';
import { registerVersion2 } from '@infrastructure/persistence/migrations/version-2';
import { registerVersion3 } from '@infrastructure/persistence/migrations/version-3';
import { registerVersion4 } from '@infrastructure/persistence/migrations/version-4';
import { registerVersion5 } from '@infrastructure/persistence/migrations/version-5';
import { registerVersion6 } from '@infrastructure/persistence/migrations/version-6';
import { registerVersion7 } from '@infrastructure/persistence/migrations/version-7';
import { registerVersion8 } from '@infrastructure/persistence/migrations/version-8';
import { registerVersion9 } from '@infrastructure/persistence/migrations/version-9';
import { registerVersion10 } from '@infrastructure/persistence/migrations/version-10';
import { registerVersion11 } from '@infrastructure/persistence/migrations/version-11';
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createDependencies } from '@composition/create-dependencies';
import { createCampaignFixtures } from '../../fixtures/campaign-fixtures';
import { createParticipant } from '@domain/campaign/participants';
import { createChapter } from '@domain/narrative/chapters';
import { createMission } from '@domain/narrative/missions';
import { createObjective } from '@domain/narrative/objectives';
import { createScene } from '@domain/narrative/scenes';
import { createSession } from '@domain/narrative/sessions';
import type { Result } from '@domain/shared';
import type { Acceptance } from '@application/preparation';
import type { CampaignId } from '@domain/shared';

function ok<T>(r: Result<T, { message: string }>) {
  if (!r.ok) throw Error(r.error.message);
  return r.value;
}
let name: string;
let app: ReturnType<typeof createDependencies>;
const connections: Dexie[] = [];
beforeEach(() => {
  name = 'v12-fixture-' + crypto.randomUUID();
  app = createDependencies(name);
  connections.push(app.database);
});
afterEach(async () => {
  for (const database of connections.splice(0)) database.close();
  await Dexie.delete(name);
});
async function reload() {
  app.database.close();
  app = createDependencies(name);
  connections.push(app.database);
  await app.database.open();
}
const pack = {
  id: 'fixture',
  text: JSON.stringify({
    id: 'fixture',
    schemaVersion: 1,
    title: 'Synthetic',
    version: 3,
    classification: 'custom',
    tables: [
      {
        id: 'prompt',
        version: 1,
        title: 'Prompt',
        source: 'Test',
        category: 'Example',
        expression: { count: 1, sides: 6, modifier: 0 },
        entries: [{ id: 'one', min: 1, max: 6, text: 'Example contact' }],
      },
    ],
  }),
};
async function snapshot(db: Dexie) {
  return Promise.all(
    db.tables.map(async (t) => ({
      name: t.name,
      key: t.schema.primKey.src,
      indexes: t.schema.indexes.map((i) => i.src),
      rows: await t.toArray(),
    })),
  );
}

it.each([false, true])(
  'preserves all populated v11 stores and indexes, including degraded content = %s',
  async (degraded) => {
    const legacy = new Dexie(name);
    connections.push(legacy);
    for (const register of [
      registerVersion1,
      registerVersion2,
      registerVersion3,
      registerVersion4,
      registerVersion5,
      registerVersion6,
      registerVersion7,
      registerVersion8,
      registerVersion9,
      registerVersion10,
      registerVersion11,
    ])
      register(legacy);
    await legacy.open();
    expect(legacy.verno).toBe(11);
    const { ids, clock, create } = createCampaignFixtures();
    const a = create({ name: 'A' }),
      b = create({ name: 'B' });
    const chapter = ok(
      createChapter(
        ids.generate('chapter'),
        a.id,
        { title: 'Chapter', position: 1 },
        clock.now(),
      ),
    );
    const mission = ok(
      createMission(
        ids.generate('mission'),
        a.id,
        {
          chapterId: chapter.id,
          title: 'Existing mission',
          category: 'main',
          origin: 'authored',
          position: 1,
        },
        clock.now(),
      ),
    );
    const participant = ok(
      createParticipant(
        ids.generate('participant'),
        b.id,
        { name: 'Other', participationType: 'protagonist' },
        clock.now(),
      ),
    );
    const objective = ok(
      createObjective(
        ids.generate('objective'),
        a.id,
        { missionId: mission.id, title: 'Objective', position: 1 },
        clock.now(),
      ),
    );
    const scene = ok(
      createScene(
        ids.generate('scene'),
        a.id,
        { title: 'Scene', position: 1, missionId: mission.id },
        clock.now(),
      ),
    );
    const session = ok(
      createSession(
        ids.generate('session'),
        a.id,
        { title: 'Session', number: 1 },
        clock.now(),
      ),
    );
    ok(app.tableLibrary.importJson(pack.text));
    const chosen = ok(
      app.tableService.start(app.tableLibrary, 'prompt', {
        mode: 'selected',
        entryId: 'one',
      }),
    );
    const record = {
      ...app.gameplay.prepare({ kind: 'table', result: chosen }, a.id),
      interpretation: 'My note',
      disposition: 'Kept',
      suggestion: 'Revised',
    };
    const dice = ok(
      app.gameplay.dice.manual({ count: 1, sides: 6, modifier: 0 }, [5]),
    );
    const older = app.gameplay.prepare({ kind: 'dice', result: dice }, null);
    const rows = {
      campaigns: [a, b],
      participants: [participant],
      chapters: [chapter],
      missions: [mission],
      objectives: [objective],
      scenes: [scene],
      sessions: [session],
      metadata: [
        {
          key: 'workspace.selected-campaign-id',
          value: a.id,
          updatedAt: clock.now(),
        },
      ],
      campaignEvents: [
        {
          id: ids.generate('campaign-event'),
          campaignId: a.id,
          operationId: ids.generate('operation'),
          schemaVersion: 1,
          type: 'campaign.created',
          occurredAt: clock.now(),
          payload: { name: a.name },
        },
      ],
      contentPacks: degraded ? [pack, { id: 'damaged', text: '{' }] : [pack],
      rollHistory: [record, older],
    };
    for (const [store, values] of Object.entries(rows))
      await legacy.table(store).bulkAdd(values);
    const before = await snapshot(legacy);
    expect(before).toHaveLength(11);
    legacy.close();
    const db = app.database;
    await db.open();
    expect(db.verno).toBe(12);
    for (const table of [
      db.missionDrafts,
      db.missionPreparations,
      db.beatCharts,
    ])
      expect(await table.count()).toBe(0);
    expect((await app.contentPersistence.restore()).ok).toBe(!degraded);
    if (degraded) expect(app.contentPersistence.continueValidated()).toBe(true);
    expect(app.tableLibrary.get('prompt')?.packVersion).toBe(3);
    expect(ok(await app.gameplay.list(a.id))).toStrictEqual([record]);
    expect(ok(await app.gameplay.list(null))).toStrictEqual([older]);
    expect(ok(await app.gameplay.list(b.id))).toEqual([]);
    const drafts = app.preparationServices.drafts;
    expect(ok(await drafts.preparation(a.id, mission.id))).toBeNull();
    expect((await drafts.create(b.id, mission.id)).ok).toBe(false);
    const edit = ok(await drafts.create(a.id, mission.id));
    expect(edit.details.title).toBe(mission.title);
    await reload();
    expect(
      ok(await app.preparationServices.drafts.get(a.id, edit.id)).draft,
    ).toEqual(edit);
    expect(await snapshot(app.database)).toEqual(
      expect.arrayContaining(before),
    );
  },
);

async function brief(campaignId: CampaignId | null) {
  const drafts = app.preparationServices.drafts;
  return ok(
    await drafts.change(ok(await drafts.create(campaignId)), {
      type: 'edit',
      changes: {
        title: 'Follow the signal',
        category: 'gig',
        objectives: [
          {
            id: app.ids.generate('proposed-objective'),
            title: 'Find source',
            description: '',
            required: true,
          },
        ],
      },
    }),
  );
}
it('restores progression, copied alternatives and evidence without the library and replays a lost acceptance response after restart', async () => {
  const c = createCampaignFixtures().create();
  await app.database.campaigns.add(c);
  ok(app.tableLibrary.importJson(pack.text));
  const { drafts, charts, generate, accept } = app.preparationServices;
  const roll = ok(
    await ok(
      await generate(null, {
        type: 'lookup',
        choice: { packId: pack.id, tableId: 'prompt' },
        input: { mode: 'selected', entryId: 'one' },
      }),
    ).save(),
  );
  const source = ok(
    await drafts.change(await brief(null), {
      type: 'offer',
      field: 'employer',
      rollIds: [roll.id],
    }),
  );
  const ctx = () => app.executionContexts.create();
  const owner = { kind: 'draft', id: source.id } as const;
  let chart = ok(await charts.create(null, owner, ctx()));
  const id = app.ids.generate('beat'),
    alternative = app.ids.generate('beat-alternative');
  chart = ok(
    await charts.change(
      chart,
      { type: 'append', id, placement: { mode: 'guided', type: 'hook' } },
      ctx(),
    ),
  );
  chart = ok(
    await charts.change(
      chart,
      {
        type: 'inspiration',
        id,
        alternative,
        rollIds: [roll.id],
        text: 'A message',
      },
      ctx(),
    ),
  );
  chart = ok(
    await charts.change(
      chart,
      {
        type: 'beat',
        id,
        edit: {
          type: 'offer',
          id: app.ids.generate('beat-alternative'),
          source: { kind: 'authored', text: 'A letter' },
        },
      },
      ctx(),
    ),
  );
  chart = ok(
    await charts.change(
      chart,
      {
        type: 'beat',
        id,
        edit: { type: 'select', id: alternative, expected: null },
      },
      ctx(),
    ),
  );
  chart = ok(await charts.change(chart, { type: 'current', id }, ctx()));
  chart = ok(
    await charts.change(
      chart,
      { type: 'beat', id, edit: { type: 'complete', outcome: 'Received' } },
      ctx(),
    ),
  );
  const copied = ok(await drafts.copyStandalone(source, chart, c.id, ctx()));
  const copy = ok(await charts.get(c.id, { kind: 'draft', id: copied.id }))!;
  const request: Acceptance = {
    campaignId: c.id,
    id: copied.id,
    revision: copied.revision,
    chart: { id: copy.id, revision: copy.revision },
    objectives: copied.details.objectives.map((o) => o.id),
  };
  const operation = ctx();
  // Discard the response. Only the committed receipt survives a new composition.
  await accept(request, operation);
  const committed = await snapshot(app.database);
  expect(await app.database.missions.count()).toBe(1);
  await reload();
  expect(app.tableLibrary.get('prompt')).toBeUndefined();
  const services = app.preparationServices;
  const receipt = ok(await services.accept(request, operation));
  expect(await snapshot(app.database)).toStrictEqual(committed);
  expect(await app.database.objectives.count()).toBe(1);
  expect(await app.database.missionPreparations.count()).toBe(1);
  const events = ok(await app.campaignEvents.listByCampaign(c.id));
  expect(events.map((e) => e.type).sort()).toEqual([
    'beat-chart.saved',
    'mission-preparation.accepted',
    'mission.created',
    'objective.created',
  ]);
  expect(JSON.stringify(events)).not.toContain('Example contact');
  expect(ok(await services.drafts.list(null)).map((r) => r.draft)).toEqual([
    source,
  ]);
  expect(ok(await services.drafts.list(c.id)).map((r) => r.receipt)).toEqual([
    receipt,
  ]);
  expect(ok(await services.charts.get(null, owner))).toStrictEqual(chart);
  const mission = { kind: 'mission', id: receipt.missionId } as const;
  const restored = ok(await services.charts.get(c.id, mission))!;
  expect(restored).toEqual({
    ...copy,
    owner: mission,
    revision: copy.revision + 1,
    updatedAt: expect.any(String),
  });
  expect(restored.beats[0]?.alternatives).toHaveLength(2);
  expect(restored.beats[0]?.alternatives[0]).toMatchObject({
    outcome: 'Received',
    source: { evidence: [roll] },
  });
  const prep = ok(await services.drafts.preparation(c.id, mission.id))!;
  expect(prep.suggestions[0]?.evidence).toEqual([roll]);
  expect(
    ok(await services.drafts.create(c.id, mission.id)).suggestions,
  ).toEqual(
    source.suggestions.map((s, i) => ({ ...s, id: copied.suggestions[i]?.id })),
  );
  expect(
    (
      await app.preparationStore.savePreparation(
        { ...prep, id: app.ids.generate('mission-preparation') },
        null,
      )
    ).ok,
  ).toBe(false);
  expect(
    (
      await app.preparationStore.saveChart(
        {
          ...restored,
          id: app.ids.generate('beat-chart'),
          revision: 1,
          createdAt: restored.updatedAt,
        },
        null,
      )
    ).ok,
  ).toBe(false);
  expect(ok(await services.charts.get(c.id, mission))).toStrictEqual(restored);
});

it('serializes competing connections and prevents stale and cross-campaign writes', async () => {
  const { create } = createCampaignFixtures(),
    a = create(),
    b = create();
  await app.database.campaigns.bulkAdd([a, b]);
  const draft = await brief(a.id);
  const peer = createDependencies(name);
  connections.push(peer.database);
  await peer.database.open();
  const results = await Promise.all(
    [app, peer].map((d, i) =>
      d.preparationServices.drafts.change(draft, {
        type: 'edit',
        changes: { notes: String(i) },
      }),
    ),
  );
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  expect(results.find((r) => !r.ok)).toMatchObject({
    error: { code: 'CONFLICT' },
  });
  const row = ok(await peer.preparationStore.draft(a.id, draft.id));
  expect((await app.preparationStore.saveDraft(row, draft.revision)).ok).toBe(
    false,
  );
  expect(
    (
      await app.preparationStore.saveDraft(
        {
          ...row,
          draft: {
            ...row.draft,
            campaignId: b.id,
            revision: row.draft.revision + 1,
          },
        },
        row.draft.revision,
      )
    ).ok,
  ).toBe(false);
  const request = {
    id: draft.id,
    revision: row.draft.revision,
    campaignId: a.id,
    objectives: draft.details.objectives.map((o) => o.id),
    chart: null,
  };
  const context = app.executionContexts.create();
  const [one, two] = await Promise.all(
    [app, peer].map((d) => d.preparationServices.accept(request, context)),
  );
  expect(one?.ok).toBe(true);
  expect(two).toEqual(one);
  expect(await app.database.missions.count()).toBe(1);
  expect(await app.database.objectives.count()).toBe(1);
  expect(await app.database.campaignEvents.count()).toBe(3);
  expect(ok(await peer.preparationServices.drafts.list(b.id))).toEqual([]);
});

it('reports damaged rows without repairing or replacing them', async () => {
  const draft = await brief(null);
  const row = (await app.database.missionDrafts.get(draft.id))!;
  const broken = { ...row, scopeKey: 'campaign:incorrect' };
  await app.database.missionDrafts.put(broken);
  expect(
    await app.preparationServices.drafts.get(null, draft.id),
  ).toMatchObject({ ok: false, error: { code: 'PERSISTENCE_ERROR' } });
  expect(
    (
      await app.preparationServices.drafts.change(draft, {
        type: 'edit',
        changes: { notes: 'Edit' },
      })
    ).ok,
  ).toBe(false);
  expect(await app.database.missionDrafts.get(draft.id)).toStrictEqual(broken);
});

it('rolls back a mission edit, transferred chart, receipt and all events on a final Dexie write failure', async () => {
  const c = createCampaignFixtures().create();
  await app.database.campaigns.add(c);
  const { drafts, charts, accept } = app.preparationServices;
  const base = await brief(c.id);
  const ctx = () => app.executionContexts.create();
  const { missionId } = ok(
    await accept(
      {
        campaignId: c.id,
        id: base.id,
        revision: base.revision,
        chart: null,
        objectives: [],
      },
      ctx(),
    ),
  );
  const edit = ok(
    await drafts.change(ok(await drafts.create(c.id, missionId)), {
      type: 'edit',
      changes: {
        title: 'Updated',
        employer: 'Revised',
        objectives: base.details.objectives,
      },
    }),
  );
  const chart = ok(
    await charts.create(c.id, { kind: 'draft', id: edit.id }, ctx()),
  );
  const request = {
    campaignId: c.id,
    id: edit.id,
    revision: edit.revision,
    chart,
    objectives: edit.details.objectives.map((o) => o.id),
  };
  const operation = ctx();
  const before = await snapshot(app.database);
  let reached = false;
  app.database.campaignEvents.hook('creating', (_, event) => {
    if (event.type === 'mission-preparation.accepted') {
      reached = true;
      throw Error('Injected storage failure');
    }
  });
  expect((await accept(request, operation)).ok).toBe(false);
  expect(reached).toBe(true);
  await reload();
  expect(await snapshot(app.database)).toStrictEqual(before);
  expect(
    ok(await app.preparationServices.accept(request, operation)).missionId,
  ).toBe(missionId);
  expect(await app.database.missions.count()).toBe(1);
  expect(await app.database.objectives.count()).toBe(1);
  const current = ok(
    await app.preparationServices.drafts.preparation(c.id, missionId),
  )!;
  expect(current.revision).toBe(2);
  expect(current.details.employer).toBe('Revised');
  const stored = ok(
    await app.preparationServices.charts.get(c.id, {
      kind: 'mission',
      id: missionId,
    }),
  )!;
  ok(
    await app.campaignServices.commands.lifecycle.execute(
      {
        type: 'campaign.archive',
        payload: { campaignId: c.id, expectedRevision: c.revision },
      },
      ctx(),
    ),
  );
  const archived = await snapshot(app.database);
  expect(
    await app.preparationStore.savePreparation({ ...current, revision: 3 }, 2),
  ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });
  expect(
    await app.preparationStore.saveChart(
      { ...stored, revision: stored.revision + 1 },
      stored.revision,
    ),
  ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });
  expect(
    ok(await app.preparationServices.accept(request, operation)).missionId,
  ).toBe(missionId);
  expect(await snapshot(app.database)).toStrictEqual(archived);
});
