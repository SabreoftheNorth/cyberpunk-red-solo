import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createDependencies } from '@composition/create-dependencies';
import { DexieRollHistoryRepository } from '@infrastructure/persistence/repositories/dexie-roll-history-repository';
import type { RollRecord } from '@application/gameplay/roll-history';
import { interpretationOf } from '@application/gameplay/roll-history';

let app: ReturnType<typeof createDependencies>;
let repo: DexieRollHistoryRepository;
beforeEach(() => {
  app = createDependencies('roll-integrity-' + crypto.randomUUID());
  repo = new DexieRollHistoryRepository(app.database);
});
afterEach(async () => {
  await app.database.delete();
});
async function recorded() {
  const dice = app.gameplay.dice.manual(
    { count: 1, sides: 6, modifier: 0 },
    [4],
  );
  if (!dice.ok) throw Error(dice.error.message);
  const saved = await app.gameplay.record(
    { kind: 'dice', result: dice.value },
    null,
  );
  if (!saved.ok) throw Error(saved.error.message);
  return saved.value;
}
it('acknowledges replay after commit without replacing a later interpretation or accepting an ID collision', async () => {
  const original = await recorded();
  expect((await repo.interpret(original.id, null, 'Later edit', '')).ok).toBe(
    true,
  );
  expect((await repo.append(original)).ok).toBe(true);
  expect(
    await repo.append({
      ...original,
      occurredAt: '2025-01-01T00:00:00.000Z' as RollRecord['occurredAt'],
    }),
  ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });
  expect(await app.database.rollHistory.toArray()).toEqual([
    { ...original, interpretation: 'Later edit' },
  ]);
});
it('compares the editing baseline inside the transaction and makes identical retries safe', async () => {
  const { id } = await recorded();
  const results = await Promise.all([
    repo.interpret(id, null, 'First', ''),
    repo.interpret(id, null, 'Second', ''),
  ]);
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  expect(results.find((r) => !r.ok)).toMatchObject({
    error: { code: 'CONFLICT' },
  });
  const text = (await app.database.rollHistory.get(id))?.interpretation;
  if (!text) throw Error('Missing interpretation');
  expect((await repo.interpret(id, null, text, '')).ok).toBe(true);
  expect((await repo.interpret(id, null, 'Stale edit')).ok).toBe(false);
  expect((await repo.interpret(id, null, '', text)).ok).toBe(true);
  expect((await app.database.rollHistory.get(id))?.interpretation).toBe('');
});
it('reads legacy open interpretations and honors an explicit blank without touching the original attempts', async () => {
  const table = {
    id: 'sample',
    version: 1,
    title: 'Synthetic',
    category: 'Test',
    source: 'Fixture',
    expression: { count: 1, sides: 6 as const, modifier: 0 },
    entries: [{ id: 'e', min: 1, max: 6, text: 'Example' }],
  };
  const rolled = app.tableService.roll(table, { mode: 'manual', values: [2] });
  if (!rolled.ok) throw Error(rolled.error.message);
  const original = {
    question: 'What?',
    interpretation: 'Original',
    prompts: [
      {
        packId: 'test',
        classification: 'custom' as const,
        attempts: [rolled.value, rolled.value],
      },
    ],
  };
  const saved = await app.gameplay.record(
    { kind: 'open', result: original },
    null,
  );
  if (!saved.ok) throw Error(saved.error.message);
  expect(interpretationOf(saved.value)).toBe('Original');
  expect(
    (await app.gameplay.interpret(saved.value.id, null, '', 'Original')).ok,
  ).toBe(true);
  const row = await app.database.rollHistory.get(saved.value.id);
  if (!row) throw Error('Missing record');
  expect(interpretationOf(row)).toBe('');
  expect(row.result).toEqual(original);
  expect(
    await app.gameplay.interpret(row.id, null, 'Other', 'Original'),
  ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });
});
