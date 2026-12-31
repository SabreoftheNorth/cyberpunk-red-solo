import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createDependencies } from '@composition/create-dependencies';
import type { TableDefinition } from '@domain/tables/index';
const table: TableDefinition = {
  id: 'synthetic',
  version: 1,
  title: 'Synthetic',
  category: 'Test',
  source: 'Fixture',
  expression: { count: 1, sides: 6, modifier: 0 },
  entries: [
    { id: 'low', min: 1, max: 3, text: 'Low' },
    { id: 'high', min: 4, max: 6, text: 'High' },
  ],
};
describe('Table and open question history', () => {
  it('persists snapshots and rejects forged totals', async () => {
    const deps = createDependencies('phase3-table-history');
    try {
      const roll = deps.tableService.roll(table, {
        mode: 'manual',
        values: [2],
      });
      if (!roll.ok) throw new Error(roll.error.message);
      expect(
        (
          await deps.gameplay.record(
            { kind: 'table', result: roll.value },
            null,
          )
        ).ok,
      ).toBe(true);
      expect(
        (
          await deps.gameplay.record(
            {
              kind: 'table',
              result: { ...roll.value, roll: { ...roll.value.roll, total: 5 } },
            },
            null,
          )
        ).ok,
      ).toBe(false);
      const open = {
        question: 'What happened?',
        interpretation: '',
        prompts: [
          {
            packId: 'fixture',
            classification: 'custom' as const,
            attempts: [roll.value],
          },
        ],
      };
      const saved = await deps.gameplay.record(
        { kind: 'open', result: open },
        null,
      );
      if (!saved.ok) throw new Error(saved.error.message);
      expect(
        (
          await deps.gameplay.interpret(
            saved.value.id,
            null,
            'My interpretation',
          )
        ).ok,
      ).toBe(true);
      const history = await deps.gameplay.list(null);
      if (!history.ok) throw new Error(history.error.message);
      expect(history.value).toHaveLength(2);
      expect(history.value.find((r) => r.id === saved.value.id)).toMatchObject({
        result: open,
        interpretation: 'My interpretation',
      });
    } finally {
      await deps.database.delete();
    }
  });
});
