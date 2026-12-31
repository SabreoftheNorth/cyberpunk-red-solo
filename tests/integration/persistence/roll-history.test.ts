import 'fake-indexeddb/auto';
import { it, expect } from 'vitest';
import { createDependencies } from '@composition/create-dependencies';
import { DexieRollHistoryRepository } from '@infrastructure/persistence/repositories/dexie-roll-history-repository';
it('preserves original roll when interpretation changes and rejects inconsistent records', async () => {
  const deps = createDependencies(`roll-history-${crypto.randomUUID()}`);
  try {
    await deps.database.open();
    const roll = deps.gameplay.dice.manual(
      { count: 1, sides: 6, modifier: 0 },
      [4],
    );
    if (!roll.ok) throw new Error(roll.error.message);
    const saved = await deps.gameplay.record(
      { kind: 'dice', result: roll.value },
      null,
    );
    if (!saved.ok) throw new Error(saved.error.message);
    expect(
      (await deps.gameplay.interpret(saved.value.id, null, 'A clue')).ok,
    ).toBe(true);
    expect(await deps.gameplay.list(null)).toEqual({
      ok: true,
      value: [{ ...saved.value, interpretation: 'A clue' }],
    });
    const repo = new DexieRollHistoryRepository(deps.database);
    expect(
      (
        await repo.append({
          ...saved.value,
          id: deps.ids.generate('roll'),
          kind: 'dice',
          result: { ...roll.value, total: 99 },
        })
      ).ok,
    ).toBe(false);
    expect(
      (
        await deps.gameplay.interpret(
          saved.value.id,
          deps.ids.generate('campaign'),
          'Wrong scope',
        )
      ).ok,
    ).toBe(false);
    expect(await deps.database.rollHistory.count()).toBe(1);
  } finally {
    await deps.database.delete();
  }
});
