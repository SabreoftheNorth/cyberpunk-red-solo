import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Dexie from 'dexie';
import { createDependencies } from '@composition/create-dependencies';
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
import { validRollRecord } from '@infrastructure/persistence/repositories/dexie-roll-history-repository';
import { createCampaignFixtures } from '../../fixtures/campaign-fixtures';
import type { ApplicationResult } from '@application/shared/application-result';
import type { TableLink } from '@domain/tables/index';
import type { Step } from '@application/tables/resolution';
import { pendingLink, lastStep } from '@application/tables/resolution';

function ok<T>(result: ApplicationResult<T>) {
  if (!result.ok) throw Error(result.error.message);
  return result.value;
}
function table(id: string, link?: TableLink) {
  return {
    id,
    title: 'Synthetic ' + id,
    source: 'Test',
    category: 'Example',
    version: 3,
    expression: { count: 1, sides: 6 as const, modifier: 0 },
    entries: [
      {
        id: 'a',
        min: 1,
        max: 6,
        text: 'Result ' + id,
        ...(link ? { link } : {}),
      },
    ],
  };
}
const chain = [
  table('root', { tableId: 'gate', version: 3, mode: 'required' }),
  table('gate', {
    tableId: 'signal',
    version: 3,
    mode: 'conditional',
    condition: 'Is the gate locked?',
  }),
  table('signal', { tableId: 'code', version: 3, mode: 'optional' }),
  table('code'),
];
function pack(tables = chain, version = 7, schemaVersion = 2) {
  return JSON.stringify({
    id: 'synthetic',
    title: 'Fixture',
    version,
    schemaVersion,
    classification: 'homebrew',
    tables,
  });
}
const choose = { mode: 'selected', entryId: 'a' } as const;
const auto = { mode: 'automatic' } as const;
const manual = { mode: 'manual', values: [5] } as const;
const skip = { mode: 'skip' } as const;
let app: ReturnType<typeof createDependencies>;
beforeEach(() => {
  app = createDependencies('links-' + crypto.randomUUID());
});
afterEach(async () => {
  vi.restoreAllMocks();
  await app.database.delete();
});

it('opens populated v10 without rewriting campaigns, JSON, interpretations or v1 snapshots', async () => {
  const legacy = new Dexie(app.database.name);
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
  ])
    register(legacy);
  const campaign = createCampaignFixtures().create();
  const flat = table('old');
  const stored = { id: 'synthetic', text: pack([flat], 11, 1) };
  const result = ok(app.tableService.roll(flat, manual));
  const row = {
    ...app.gameplay.prepare({ kind: 'table', result }, campaign.id),
    schemaVersion: 1 as const,
    interpretation: 'Existing note',
  };
  const prompt = {
    packId: 'synthetic',
    classification: 'homebrew' as const,
    attempts: [result, result],
  };
  const open = {
    ...app.gameplay.prepare(
      {
        kind: 'open',
        result: {
          question: 'Legacy?',
          prompts: [prompt],
          interpretation: 'Nested',
        },
      },
      null,
    ),
    schemaVersion: 1 as const,
    interpretation: '',
  };
  try {
    await legacy.open();
    expect(legacy.verno).toBe(10);
    await legacy.table('campaigns').add(campaign);
    await legacy.table('contentPacks').add(stored);
    await legacy.table('rollHistory').bulkAdd([row, open]);
  } finally {
    legacy.close();
  }
  await app.database.open();
  expect(app.database.verno).toBe(11);
  ok(await app.contentPersistence.restore());
  expect(await app.database.campaigns.toArray()).toEqual([campaign]);
  expect(await app.database.contentPacks.toArray()).toEqual([stored]);
  expect(ok(await app.gameplay.list(campaign.id))).toStrictEqual([row]);
  expect(ok(await app.gameplay.list(null))).toStrictEqual([open]);
  ok(
    await app.gameplay.review(row.id, campaign.id, {
      field: 'disposition',
      value: 'Kept',
      expected: null,
    }),
  );
  app.database.close();
  await app.database.open();
  expect(ok(await app.gameplay.list(campaign.id))).toStrictEqual([
    { ...row, disposition: 'Kept' },
  ]);
});
it('rejects missing, incompatible, cyclic and excessive paths before publishing any table', async () => {
  const list = (n: number) =>
    Array.from({ length: n }, (_, i) =>
      table(
        't' + i,
        i + 1 < n
          ? { tableId: 't' + (i + 1), version: 3, mode: 'required' }
          : undefined,
      ),
    ).reverse();
  for (const text of [
    pack([table('a', { tableId: 'missing', version: 3, mode: 'optional' })]),
    pack([
      table('a', { tableId: 'b', version: 4, mode: 'required' }),
      table('b'),
    ]),
    pack([
      table('a', {
        tableId: 'b',
        version: 3,
        mode: 'conditional',
        condition: ' ',
      }),
      table('b'),
    ]),
    pack([
      table('a', { tableId: 'b', version: 3, mode: 'optional' }),
      table('b', {
        tableId: 'a',
        version: 3,
        mode: 'conditional',
        condition: 'Continue?',
      }),
    ]),
    pack(list(9)),
    pack(chain, 1, 1),
  ]) {
    expect((await app.contentPersistence.importJson(text)).ok).toBe(false);
    expect(app.tableLibrary.catalog()).toHaveLength(0);
    expect(await app.database.contentPacks.count()).toBe(0);
  }
  ok(await app.contentPersistence.importJson(pack(list(8))));
  expect(
    ok(app.tableService.start(app.tableLibrary, 't0', auto)).steps,
  ).toHaveLength(7);
});
it('uses no dice for choices, pauses for fresh readings and validates the full history path', () => {
  const { tableService: t, tableLibrary: l, gameplay } = app;
  ok(l.importJson(pack()));
  const random = vi.spyOn(app.random, 'nextInteger').mockReturnValue(2);
  expect(t.start(l, 'root', { ...choose, entryId: 'unknown' }).ok).toBe(false);
  const root = ok(t.start(l, 'root', choose));
  expect(root).toMatchObject({
    origin: 'selected',
    roll: null,
    pack: { packVersion: 7, packId: 'synthetic', classification: 'homebrew' },
  });
  expect(t.follow<Step>(l, root, skip).ok).toBe(false);
  expect(t.follow<Step>(l, root, { mode: 'manual', values: [] }).ok).toBe(
    false,
  );
  const gate = ok(t.follow<Step>(l, root, manual));
  expect(lastStep(gate).roll).toMatchObject({ total: 5, origin: 'manual' });
  const declined = ok(t.follow<Step>(l, gate, skip));
  expect(pendingLink(declined)).toBeUndefined();
  expect(t.follow<Step>(l, declined, auto).ok).toBe(false);
  const signal = ok(t.follow<Step>(l, gate, choose));
  expect(pendingLink(signal)?.mode).toBe('optional');
  expect(random).not.toHaveBeenCalled();
  const complete = ok(t.follow<Step>(l, signal, auto));
  expect(random).toHaveBeenCalledTimes(1);
  const row = gameplay.prepare({ kind: 'table', result: complete }, null);
  expect(validRollRecord(row)).toBe(true);
  for (const forged of [
    { ...complete, steps: [lastStep(complete)] },
    { ...complete, skipped: true },
    { ...root, skipped: true },
    {
      ...root,
      entry: {
        ...root.entry,
        link: { tableId: 'root', version: 3, mode: 'optional' },
      },
    },
    { ...root, roll: lastStep(complete).roll },
    { ...complete, pack: { ...complete.pack, packVersion: 0 } },
    { ...complete, steps: Array(8).fill(lastStep(gate)) },
  ])
    expect(
      validRollRecord({ ...row, kind: 'table', result: forged } as typeof row),
    ).toBe(false);
  const automatic = ok(t.start(l, 'root', auto));
  expect(automatic.steps).toHaveLength(1);
  expect(pendingLink(automatic)?.mode).toBe('conditional');
  expect(random).toHaveBeenCalledTimes(3);
});
it('retains all attempts and independent edits after pack loss, stale writes and an ambiguous retry', async () => {
  const { gameplay: g, openQuestions: q, contentPersistence: c } = app;
  ok(await c.importJson(pack()));
  const first = ok(q.ask('Where?', [{ tableId: 'root', dice: auto }]));
  const second = ok(q.follow(first, 0, manual));
  const third = ok(q.follow(second, 0, skip));
  const result = ok(q.reroll(third, 0, manual));
  expect(result.prompts[0]?.attempts).toHaveLength(2);
  expect(result.prompts[0]?.attempts[0]?.skipped).toBe(true);
  expect(first.prompts[0]?.attempts[0]?.steps).toHaveLength(1);
  const row = ok(await g.record({ kind: 'open', result }, null));
  expect(row.schemaVersion).toBe(2);
  const keep = { field: 'disposition', value: 'Kept', expected: null } as const;
  expect(
    (await g.review(row.id, createCampaignFixtures().create().id, keep)).ok,
  ).toBe(false);
  ok(await g.review(row.id, null, keep));
  const edit = {
    field: 'suggestion',
    value: 'My version',
    expected: '',
  } as const;
  ok(await g.review(row.id, null, edit));
  ok(await g.interpret(row.id, null, 'My note', ''));
  expect(
    await g.review(row.id, null, { ...edit, value: 'Stale' }),
  ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });
  expect((await g.review(row.id, null, { ...keep, value: 'Passed' })).ok).toBe(
    false,
  );
  ok(
    await g.review(row.id, null, {
      ...keep,
      value: 'Passed',
      expected: 'Kept',
    }),
  );
  ok(await g.save(row));
  const forged = structuredClone(row);
  if (forged.kind !== 'open') throw Error('Missing result');
  Object.assign(forged.result.prompts[0]?.attempts[1]?.pack ?? {}, {
    packVersion: 9,
  });
  expect(validRollRecord(forged)).toBe(false);
  await app.database.contentPacks.put({ id: 'synthetic', text: '{' });
  app.database.close();
  app = createDependencies(app.database.name);
  expect((await app.contentPersistence.restore()).ok).toBe(false);
  expect(app.contentPersistence.continueValidated()).toBe(true);
  expect(app.tableLibrary.catalog()).toHaveLength(0);
  expect(ok(await app.gameplay.list(null))).toStrictEqual([
    {
      ...row,
      disposition: 'Passed',
      suggestion: 'My version',
      interpretation: 'My note',
    },
  ]);
  expect(app.openQuestions.follow(result, 0, manual).ok).toBe(false);
  expect(app.openQuestions.reroll(result, 0, auto).ok).toBe(false);
  ok(
    await app.gameplay.review(row.id, null, {
      ...keep,
      value: null,
      expected: 'Passed',
    }),
  );
  expect(ok(await app.gameplay.list(null))[0]?.disposition).toBeUndefined();
});
it('rejects a different pack revision and runtime cycles without rolling the target', () => {
  const { tableLibrary: l, tableService: t, openQuestions: q } = app;
  ok(l.importJson(pack()));
  const root = ok(t.start(l, 'root', manual));
  const open = ok(q.ask('What?', [{ tableId: 'root', dice: manual }]));
  const random = vi.spyOn(app.random, 'nextInteger');
  const gate = l.get('gate');
  if (!gate) throw Error('Missing gate');
  const lookup = vi.spyOn(l, 'get');
  lookup.mockReturnValueOnce({ ...gate, packVersion: 8 });
  expect(t.follow<Step>(l, root, auto).ok).toBe(false);
  const original = l.get('root');
  if (!original) throw Error('Missing root');
  lookup.mockReturnValueOnce({ ...original, packVersion: 8 });
  expect(q.reroll(open, 0, auto).ok).toBe(false);
  expect(
    t.follow<Step>(
      l,
      {
        ...root,
        entry: {
          ...root.entry,
          link: { tableId: 'root', version: 3, mode: 'required' },
        },
      },
      auto,
    ).ok,
  ).toBe(false);
  expect(random).not.toHaveBeenCalled();
});
it('blocks review writes to archived results and keeps selected snapshots intact', async () => {
  const { tableLibrary: l, tableService: t, gameplay: g, database: db } = app;
  ok(l.importJson(pack()));
  const campaign = createCampaignFixtures().create();
  await db.campaigns.add(campaign);
  const result = ok(t.start(l, 'code', choose));
  const row = ok(await g.record({ kind: 'table', result }, campaign.id));
  const edit = {
    field: 'suggestion',
    expected: '',
    value: 'x'.repeat(10001),
  } as const;
  expect((await g.review(row.id, campaign.id, edit)).ok).toBe(false);
  await db.campaigns.update(campaign.id, { status: 'archived' });
  expect(
    (await g.review(row.id, campaign.id, { ...edit, value: 'attempt' })).ok,
  ).toBe(false);
  expect(
    (
      await g.review(row.id, campaign.id, {
        field: 'disposition',
        value: 'Passed',
        expected: null,
      })
    ).ok,
  ).toBe(false);
  expect(ok(await g.list(campaign.id))).toStrictEqual([row]);
});
