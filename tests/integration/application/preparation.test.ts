import 'fake-indexeddb/auto';
import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { createDependencies } from '@composition/create-dependencies';
import {
  acceptMission,
  availability,
  ChartService,
  DraftService,
  prepareGeneration,
} from '@application/preparation';
import type {
  Acceptance,
  GenerationRequest,
  Scope,
} from '@application/preparation';
import type { MissionDraft } from '@domain/narrative/mission-builder';
import type { BeatChart } from '@domain/narrative/beat-charts';
import type { ApplicationResult } from '@application/shared/application-result';
import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';
import { preparationStore } from '../../fixtures/preparation-store';

function ok<T>(r: ApplicationResult<T>) {
  if (!r.ok) throw Error(r.error.message);
  return r.value;
}
describe.each(['memory', 'dexie'])('%s preparation repository', (adapter) => {
  function setup() {
    const app = createDependencies('prep-' + crypto.randomUUID());
    if (adapter === 'dexie') return app;
    return { ...app, ...preparationStore(app.transaction) };
  }
  let d: ReturnType<typeof setup>;
  let drafts: DraftService;
  let charts: ChartService;
  const context = () => d.executionContexts.create();
  async function campaign() {
    return ok(
      await d.campaignServices.commands.create.execute(
        {
          type: 'campaign.create',
          payload: { name: 'Fixture', approach: 'hybrid' },
        },
        context(),
      ),
    );
  }
  const auto = { mode: 'automatic' } as const;
  const manual = (...values: number[]) => ({ mode: 'manual' as const, values });
  const chosen = (n: number) => ({
    mode: 'selected' as const,
    entryId: 'e' + n,
  });
  const owner = (draft: MissionDraft) => ({
    kind: 'draft' as const,
    id: draft.id,
  });
  function request(
    draft: MissionDraft,
    chart: BeatChart | null = null,
  ): Acceptance {
    if (!draft.campaignId) throw Error('Missing campaign');
    return {
      campaignId: draft.campaignId,
      id: draft.id,
      revision: draft.revision,
      chart: chart ? { id: chart.id, revision: chart.revision } : null,
      objectives: draft.details.objectives.map((o) => o.id),
    };
  }
  async function generate(scope: Scope, q: GenerationRequest) {
    return ok(await ok(await prepareGeneration(d, scope, q)).save());
  }
  async function brief(scope: Scope) {
    const base = ok(await drafts.create(scope));
    return ok(
      await drafts.change(base, {
        type: 'edit',
        changes: {
          title: 'Dispatch',
          category: 'gig',
          notes: 'Public brief',
          employer: 'Local courier',
          objectives: ['North', 'South'].map((title) => ({
            id: d.ids.generate('proposed-objective'),
            title,
            description: '',
            required: false,
          })),
        },
      }),
    );
  }
  function table(id: string, sides = 10) {
    return {
      id,
      version: 1,
      title: 'Fixture',
      category: 'Fixture',
      source: 'Synthetic',
      expression: { count: 1, sides, modifier: 0 },
      entries: Array.from({ length: sides }, (_, i) => ({
        id: 'e' + (i + 1),
        min: i + 1,
        max: i + 1,
        text: 'Example ' + (i + 1),
      })),
    };
  }
  const pack = {
    schemaVersion: 1,
    id: 'spm.private',
    title: 'Synthetic',
    classification: 'official',
    version: 1,
  };
  function install() {
    ok(
      d.tableLibrary.importJson(
        JSON.stringify({
          ...pack,
          tables: [
            table('spm.hooks'),
            table('spm.developments', 100),
            table('spm.cliffhangers', 100),
            table('spm.mission-types', 100),
          ],
        }),
      ),
    );
  }
  beforeEach(async () => {
    d = setup();
    drafts = new DraftService(d);
    charts = new ChartService(d);
    await d.database.open();
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await d.database.delete();
  });

  it('accepts explicitly reviewed objectives without any pack and replays an identical receipt exactly once', async () => {
    const c = await campaign();
    const draft = await brief(c.id);
    expect(await d.database.missions.count()).toBe(0);
    const input = request(draft);
    const review = { ...input, objectives: input.objectives.slice(1) };
    const ctx = context();
    const receipt = ok(await acceptMission(d, review, ctx));
    expect(ok(await acceptMission(d, review, ctx))).toEqual(receipt);
    expect((await acceptMission(d, input, ctx)).ok).toBe(false);
    expect((await acceptMission(d, review, context())).ok).toBe(false);
    expect(
      (
        await drafts.change(draft, {
          type: 'edit',
          changes: { title: 'Retry' },
        })
      ).ok,
    ).toBe(false);
    expect(await d.database.missions.toArray()).toMatchObject([
      { title: 'Dispatch', status: 'planned', origin: 'authored' },
    ]);
    expect(await d.database.objectives.toArray()).toMatchObject([
      { title: 'South', status: 'pending' },
    ]);
    expect(
      ok(await drafts.preparation(c.id, receipt.missionId))?.details.employer,
    ).toBe('Local courier');
    expect(
      ok(await d.campaignEvents.listByCampaign(c.id))
        .filter((e) => e.operationId === ctx.operationId)
        .map((e) => e.type)
        .sort(),
    ).toEqual([
      'mission-preparation.accepted',
      'mission.created',
      'objective.created',
    ]);
    expect(d.database.verno).toBe(12);
  });
  it('rolls back a late event failure across missions, objectives, chart transfer, receipt and preparation', async () => {
    const c = await campaign();
    const draft = await brief(c.id);
    const chart = ok(await charts.create(c.id, owner(draft), context()));
    const input = request(draft, chart);
    const ctx = context();
    const append = d.campaignEvents.append.bind(d.campaignEvents);
    const spy = vi
      .spyOn(d.campaignEvents, 'append')
      .mockImplementation(async (e) =>
        e.type === 'mission-preparation.accepted'
          ? applicationFailure(
              createApplicationError('PERSISTENCE_ERROR', 'failed final event'),
            )
          : append(e),
      );
    expect(await acceptMission(d, input, ctx)).toMatchObject({
      ok: false,
      error: { message: 'failed final event' },
    });
    expect(await d.database.missions.count()).toBe(0);
    expect(await d.database.objectives.count()).toBe(0);
    expect(
      ok(await d.campaignEvents.listByCampaign(c.id)).some(
        (e) => e.operationId === ctx.operationId,
      ),
    ).toBe(false);
    expect(ok(await drafts.get(c.id, draft.id)).receipt).toBeNull();
    expect(ok(await charts.get(c.id, owner(draft)))).toEqual(chart);
    spy.mockRestore();
    const receipt = ok(await acceptMission(d, input, ctx));
    expect(
      ok(await charts.get(c.id, { kind: 'mission', id: receipt.missionId })),
    ).toMatchObject({ id: chart.id, revision: 2 });
    expect(ok(await charts.get(c.id, owner(draft)))).toBeNull();
  });
  it('checks draft, mission, preparation and chart revisions without replacing existing records', async () => {
    const c = await campaign();
    const draft = await brief(c.id);
    expect(
      (
        await drafts.change(
          { ...draft, revision: 1 },
          { type: 'edit', changes: { title: 'stale' } },
        )
      ).ok,
    ).toBe(false);
    const receipt = ok(await acceptMission(d, request(draft), context()));
    const edit = ok(await drafts.create(c.id, receipt.missionId));
    const stale = ok(await drafts.create(c.id, receipt.missionId));
    expect(edit.details.employer).toBe('Local courier');
    const revised = ok(
      await drafts.change(edit, {
        type: 'edit',
        changes: { employer: 'New employer', title: 'New brief' },
      }),
    );
    ok(await acceptMission(d, request(revised), context()));
    expect((await acceptMission(d, request(stale), context())).ok).toBe(false);
    const later = ok(await drafts.create(c.id, receipt.missionId));
    ok(
      await d.missionServices.commands.execute.execute(
        {
          type: 'mission.update',
          payload: {
            campaignId: c.id,
            missionId: receipt.missionId,
            expectedRevision: 2,
            changes: { notes: 'External edit' },
          },
        },
        context(),
      ),
    );
    expect((await acceptMission(d, request(later), context())).ok).toBe(false);
    expect(await d.database.missions.toArray()).toMatchObject([
      { title: 'New brief', notes: 'External edit' },
    ]);
    expect(await d.database.objectives.count()).toBe(2);
    const next = ok(await drafts.create(c.id, receipt.missionId));
    const chart = ok(await charts.create(c.id, owner(next), context()));
    expect((await acceptMission(d, request(next), context())).ok).toBe(false);
    ok(
      await charts.create(
        c.id,
        { kind: 'mission', id: receipt.missionId },
        context(),
      ),
    );
    expect((await acceptMission(d, request(next, chart), context())).ok).toBe(
      false,
    );
    expect(ok(await d.missions.getById(c.id, receipt.missionId)).revision).toBe(
      3,
    );
  });
  it('rejects missing relationships, wrong scopes, unconfirmed proposals and archive writes', async () => {
    const c = await campaign(),
      other = await campaign();
    const draft = await brief(c.id);
    const input = request(draft);
    expect(
      (await acceptMission(d, { ...input, campaignId: other.id }, context()))
        .ok,
    ).toBe(false);
    expect(
      (
        await acceptMission(
          d,
          { ...input, objectives: [d.ids.generate('proposed-objective')] },
          context(),
        )
      ).ok,
    ).toBe(false);
    expect(
      (
        await drafts.change(draft, {
          type: 'edit',
          changes: { chapterId: d.ids.generate('chapter') },
        })
      ).ok,
    ).toBe(false);
    expect(ok(await drafts.list(other.id))).toEqual([]);
    expect((await drafts.get(null, draft.id)).ok).toBe(false);
    const chart = ok(await charts.create(c.id, owner(draft), context()));
    expect((await charts.create(c.id, owner(draft), context())).ok).toBe(false);
    const id = d.ids.generate('beat');
    const next = ok(
      await charts.change(
        chart,
        { type: 'append', id, placement: { mode: 'guided', type: 'hook' } },
        context(),
      ),
    );
    expect(
      (await charts.change(chart, { type: 'current', id }, context())).ok,
    ).toBe(false);
    expect(
      (
        await charts.change(
          next,
          {
            type: 'beat',
            id,
            edit: { type: 'scenes', sceneIds: [d.ids.generate('scene')] },
          },
          context(),
        )
      ).ok,
    ).toBe(false);
    ok(
      await d.campaignServices.commands.lifecycle.execute(
        {
          type: 'campaign.archive',
          payload: { campaignId: c.id, expectedRevision: c.revision },
        },
        context(),
      ),
    );
    expect((await acceptMission(d, request(draft, next), context())).ok).toBe(
      false,
    );
    expect(
      (await drafts.change(draft, { type: 'edit', changes: { notes: 'x' } }))
        .ok,
    ).toBe(false);
    expect(
      (await charts.change(next, { type: 'current', id }, context())).ok,
    ).toBe(false);
    expect(
      (await prepareGeneration(d, c.id, { type: 'first-middle', dice: auto }))
        .ok,
    ).toBe(false);
    expect(ok(await charts.get(c.id, owner(draft)))).toEqual(next);
    expect(await d.database.missions.count()).toBe(0);
  });
  it('uses persisted table results and preserves the Hook and its explicit follow-up through standalone copying', async () => {
    install();
    const source = await brief(null);
    const first = await generate(null, {
      type: 'lookup',
      choice: { role: 'hook' },
      input: chosen(8),
    });
    const second = await generate(null, {
      type: 'lookup',
      choice: { role: 'cliffhanger' },
      input: manual(100),
    });
    const die = await generate(null, { type: 'first-middle', dice: manual(4) });
    const id = d.ids.generate('beat'),
      alternative = d.ids.generate('beat-alternative');
    let chart = ok(await charts.create(null, owner(source), context()));
    chart = ok(
      await charts.change(
        chart,
        { type: 'append', id, placement: { mode: 'guided', type: 'hook' } },
        context(),
      ),
    );
    chart = ok(
      await charts.change(
        chart,
        { type: 'lookup', id, alternative, rollId: first.id },
        context(),
      ),
    );
    const select = {
      type: 'beat',
      id,
      edit: { type: 'select', id: alternative, expected: null },
    } as const;
    expect((await charts.change(chart, select, context())).ok).toBe(false);
    expect(
      (
        await charts.change(
          chart,
          { type: 'hook-follow', id, alternative, rollId: first.id },
          context(),
        )
      ).ok,
    ).toBe(false);
    chart = ok(
      await charts.change(
        chart,
        { type: 'hook-follow', id, alternative, rollId: second.id },
        context(),
      ),
    );
    expect(chart.beats[0]?.selectedId).toBeNull();
    chart = ok(await charts.change(chart, select, context()));
    chart = ok(await charts.change(chart, { type: 'current', id }, context()));
    chart = ok(
      await charts.change(
        chart,
        { type: 'first-middle', id: d.ids.generate('beat'), rollId: die.id },
        context(),
      ),
    );
    expect(chart.beats[1]?.placement.type).toBe('development');
    const c = await campaign();
    expect(
      (await drafts.copyStandalone(source, null, c.id, context())).ok,
    ).toBe(false);
    const copy = ok(
      await drafts.copyStandalone(source, chart, c.id, context()),
    );
    expect(copy.id).not.toBe(source.id);
    expect(copy.details.objectives[0]?.id).not.toBe(
      source.details.objectives[0]?.id,
    );
    const copied = ok(await charts.get(c.id, owner(copy)));
    expect(copied?.id).not.toBe(chart.id);
    expect(copied?.currentId).toBe(copied?.beats[0]?.id);
    expect(copied?.currentId).not.toBe(id);
    expect(copied?.beats[0]?.selectedId).toBe(
      copied?.beats[0]?.alternatives[0]?.id,
    );
    expect(copied?.beats[0]?.alternatives[0]).toMatchObject({
      source: { lookup: { record: { id: first.id, result: { roll: null } } } },
      followUp: {
        lookup: { record: { id: second.id, result: { roll: { total: 100 } } } },
      },
    });
    expect(ok(await charts.get(null, owner(source)))).toEqual(chart);
    expect(ok(await d.gameplay.list(c.id))).toHaveLength(0);
    expect(await d.database.missions.count()).toBe(0);
  });
  it('keeps hybrid edits, rejection, history and Open Question rerolls separate', async () => {
    install();
    const c = await campaign();
    const closed = await generate(c.id, {
      type: 'closed',
      question: { question: 'Is it urgent?', probability: 'likely' },
      dice: manual(75),
    });
    const open = await generate(c.id, {
      type: 'open',
      question: 'What?',
      prompts: [{ choice: { role: 'missionType' }, dice: manual(1) }],
    });
    const reroll = await generate(c.id, {
      type: 'reroll',
      previous: open.id,
      index: 0,
      dice: manual(100),
    });
    ok(await d.gameplay.interpret(reroll.id, c.id, 'Original note', ''));
    ok(
      await d.gameplay.review(reroll.id, c.id, {
        field: 'disposition',
        value: 'Kept',
        expected: null,
      }),
    );
    let draft = await brief(c.id);
    const add = {
      type: 'offer',
      field: 'employer',
      rollIds: [closed.id, reroll.id],
    } as const;
    expect((await drafts.change(await brief(null), add)).ok).toBe(false);
    draft = ok(await drafts.change(draft, add));
    const id = draft.suggestions[0]!.id;
    expect(draft.details.employer).toBe('Local courier');
    draft = ok(
      await drafts.change(draft, {
        type: 'review',
        id,
        action: { type: 'modify', text: 'An ally' },
      }),
    );
    expect(
      (
        await drafts.change(draft, {
          type: 'review',
          id,
          action: { type: 'use' },
        })
      ).ok,
    ).toBe(false);
    draft = ok(
      await drafts.change(draft, {
        type: 'review',
        id,
        action: { type: 'use', replaceExpected: 'Local courier' },
      }),
    );
    draft = ok(await drafts.change(draft, add));
    draft = ok(
      await drafts.change(draft, {
        type: 'review',
        id: draft.suggestions[1]!.id,
        action: { type: 'reject' },
      }),
    );
    expect(draft.details.employer).toBe('An ally');
    expect(draft.suggestions[0]?.evidence[1]).toMatchObject({
      interpretation: 'Original note',
      disposition: 'Kept',
      result: {
        prompts: [
          { attempts: [{ roll: { total: 1 } }, { roll: { total: 100 } }] },
        ],
      },
    });
    expect(await d.database.missions.count()).toBe(0);
    const receipt = ok(await acceptMission(d, request(draft), context()));
    expect(
      ok(await drafts.preparation(c.id, receipt.missionId))?.suggestions,
    ).toEqual(draft.suggestions);
    expect(ok(await d.missions.getById(c.id, receipt.missionId)).origin).toBe(
      'mixed',
    );
  });
  it('requires explicit custom selection and never substitutes demonstration content', async () => {
    ok(await d.contentPersistence.installStarter());
    const choice = { role: 'hook' } as const;
    expect(availability(d.tableLibrary, choice)).toMatchObject({
      ok: false,
      error: { message: expect.stringContaining('Missing') },
    });
    const custom = {
      id: 'test',
      title: 'Synthetic',
      version: 1,
      classification: 'custom',
      schemaVersion: 2,
      tables: [
        {
          ...table('outer'),
          entries: [
            {
              id: 'a',
              min: 1,
              max: 10,
              text: 'Outer',
              link: { tableId: 'inner', version: 1, mode: 'optional' },
            },
          ],
        },
        table('inner'),
      ],
    };
    ok(d.tableLibrary.importJson(JSON.stringify(custom)));
    const root = await generate(null, {
      type: 'lookup',
      choice: { packId: 'test', tableId: 'outer' },
      input: manual(2),
    });
    expect(
      (
        await prepareGeneration(d, null, {
          type: 'follow',
          previous: root.id,
          input: manual(),
        })
      ).ok,
    ).toBe(false);
    const result = await generate(null, {
      type: 'follow',
      previous: root.id,
      input: chosen(5),
    });
    expect(result).toMatchObject({
      result: {
        pack: { classification: 'custom' },
        steps: [{ roll: null, entry: { text: 'Example 5' } }],
      },
    });
    expect(
      (
        await prepareGeneration(d, null, {
          type: 'lookup',
          choice,
          input: auto,
        })
      ).ok,
    ).toBe(false);
    expect(
      availability(d.tableLibrary, { tableId: 'inner', packId: 'wrong' }).ok,
    ).toBe(false);
    expect(await d.database.rollHistory.count()).toBe(2);
  });
  it('retries an ambiguous history save without consuming another die or changing identity', async () => {
    install();
    const draws = vi.spyOn(d.random, 'nextInteger').mockReturnValue(7);
    const op = ok(
      await prepareGeneration(d, null, {
        type: 'lookup',
        choice: { role: 'missionType' },
        input: auto,
      }),
    );
    const save = d.gameplay.save.bind(d.gameplay);
    vi.spyOn(d.gameplay, 'save').mockImplementationOnce(async (record) => {
      ok(await save(record));
      return applicationFailure(
        createApplicationError('PERSISTENCE_ERROR', 'Acknowledgement lost'),
      );
    });
    expect((await op.save()).ok).toBe(false);
    expect(ok(await op.save())).toEqual(op.record);
    expect(ok(await d.gameplay.list(null))).toEqual([op.record]);
    expect(draws).toHaveBeenCalledOnce();
  });

  it('rejects incompatible role metadata before drawing and still allows authored preparation', async () => {
    install();
    const get = d.tableLibrary.get.bind(d.tableLibrary);
    const row = get('spm.hooks')!;
    const def = row.definition;
    const spy = vi.spyOn(d.tableLibrary, 'get');
    const draws = vi.spyOn(d.random, 'nextInteger');
    const choice = { role: 'hook' } as const;
    for (const variant of [
      { ...row, packId: 'other' },
      { ...row, classification: 'custom' as const },
      { ...row, packVersion: 2 },
      { ...row, definition: { ...def, id: 'other' } },
      { ...row, definition: { ...def, version: 2 } },
      ...[{ count: 2 }, { sides: 100 as const }, { modifier: 1 }].map(
        (change) => ({
          ...row,
          definition: { ...def, expression: { ...def.expression, ...change } },
        }),
      ),
    ]) {
      spy.mockReturnValue(variant);
      expect(
        await prepareGeneration(d, null, {
          type: 'lookup',
          choice,
          input: auto,
        }),
      ).toMatchObject({
        ok: false,
        error: { message: expect.stringContaining('Incompatible spm.hooks') },
      });
    }
    expect(draws).not.toHaveBeenCalled();
    expect((await brief(null)).details.title).toBe('Dispatch');
  });

  it('requires explicit detail resolution and verifies every optional target and revision before use', async () => {
    const targets = [
      'corporate-high-tech-items',
      'moderate-community-items',
      'street-combat-zone-items',
      'nomad-outskirts-items',
    ];
    for (const linked of [true, false]) {
      const prefix = linked ? 'linked.spm.' : 'spm.';
      const root = table(prefix + 'mission-items-category', 6);
      const children = targets.map((name, i) => {
        const child = table(prefix + name);
        return i !== 2
          ? child
          : {
              ...child,
              expression: { ...child.expression, count: 2 },
              entries: [{ id: 'only', min: 2, max: 20, text: 'Synthetic' }],
            };
      });
      const entries = children.map((t, i) => ({
        id: 'e' + i,
        min: i + 1,
        max: i === 3 ? 6 : i + 1,
        text: 'Group ' + i,
        ...(linked
          ? { link: { mode: 'optional', tableId: t.id, version: 1 } }
          : {}),
      }));
      ok(
        d.tableLibrary.importJson(
          JSON.stringify({
            ...pack,
            schemaVersion: linked ? 2 : 1,
            id: linked ? 'spm.private.links' : pack.id,
            tables: [{ ...root, entries }, ...children],
          }),
        ),
      );
      const choice = { role: 'item', linked } as const;
      const category = await generate(null, {
        type: 'lookup',
        choice,
        input: chosen(2),
      });
      expect(category.result).not.toHaveProperty('steps');
      const follow = (values: number[]): GenerationRequest =>
        linked
          ? { type: 'follow', previous: category.id, input: manual(...values) }
          : {
              type: 'detail',
              role: 'item',
              previous: category.id,
              input: manual(...values),
            };
      expect((await prepareGeneration(d, null, follow([1]))).ok).toBe(false);
      const detail = await generate(null, follow([1, 10]));
      const expected = { table: { id: children[2]!.id }, roll: { total: 11 } };
      expect(detail.result).toMatchObject(
        linked ? { steps: [expected] } : expected,
      );
      expect(
        (
          await prepareGeneration(d, null, {
            type: 'detail',
            role: 'employer',
            previous: category.id,
            input: auto,
          })
        ).ok,
      ).toBe(false);
      if (linked) {
        const get = d.tableLibrary.get.bind(d.tableLibrary);
        const spy = vi.spyOn(d.tableLibrary, 'get');
        spy.mockImplementation((id) =>
          id === children[3]?.id ? undefined : get(id),
        );
        expect(availability(d.tableLibrary, choice).ok).toBe(false);
        const original = get(root.id)!;
        const bad = {
          ...original,
          definition: {
            ...original.definition,
            entries: original.definition.entries.map((e) => ({
              ...e,
              link: {
                mode: 'optional' as const,
                tableId: children[0]!.id,
                version: 1,
              },
            })),
          },
        };
        spy.mockImplementation((id) => (id === root.id ? bad : get(id)));
        expect(availability(d.tableLibrary, choice).ok).toBe(false);
        spy.mockRestore();
      }
    }
  });
});
