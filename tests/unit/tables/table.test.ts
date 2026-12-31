import { describe, expect, it } from 'vitest';
import { validateTable, resolveTable } from '@domain/tables/index';
import type { TableDefinition } from '@domain/tables/index';
import { resolveDice } from '@domain/dice/index';
import { DiceService } from '@application/dice/dice-service';
import { TableService } from '@application/tables/table-service';
import { SequenceRandomSource } from '../../fixtures/application-dependencies';

const table: TableDefinition = {
  id: 'fixture.table',
  version: 1,
  title: 'Synthetic table',
  category: 'Test',
  source: 'Synthetic fixture',
  expression: { count: 1, sides: 6, modifier: 0 },
  entries: [
    { id: 'a', min: 1, max: 3, text: 'Alpha' },
    { id: 'b', min: 4, max: 6, text: 'Beta' },
  ],
};
const service = (values: readonly number[] = []) =>
  new TableService(new DiceService(new SequenceRandomSource(values)));
describe('Random tables', () => {
  it.each([1, 2, 3, 4, 5, 6])('resolves inclusive total %i', (value) => {
    const result = service().roll(table, { mode: 'manual', values: [value] });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.entry.id).toBe(value <= 3 ? 'a' : 'b');
  });
  it('supports automatic resolution', () => {
    const result = service([6]).roll(table, { mode: 'automatic' });
    expect(result.ok && result.value.roll.origin).toBe('automatic');
  });
  it('accepts unordered entries', () =>
    expect(
      validateTable({ ...table, entries: [...table.entries].reverse() }).ok,
    ).toBe(true));
  it.each(
    [
      [],
      [{ id: 'a', min: 1, max: 5, text: 'A' }],
      [{ id: 'a', min: 1, max: 7, text: 'A' }],
      [
        { id: 'a', min: 1, max: 2, text: 'A' },
        { id: 'b', min: 4, max: 6, text: 'B' },
      ],
      [
        { id: 'a', min: 1, max: 4, text: 'A' },
        { id: 'b', min: 4, max: 6, text: 'B' },
      ],
      [
        { id: 'a', min: 1, max: 3, text: 'A' },
        { id: 'a', min: 4, max: 6, text: 'B' },
      ],
      [{ id: 'a', min: 1, max: 6, text: ' ' }],
    ].map((entries) => ({ entries })),
  )('rejects invalid ranges or entries %#', ({ entries }) =>
    expect(validateTable({ ...table, entries }).ok).toBe(false),
  );
  it.each([0, 7, 1.5, NaN])('rejects invalid manual value %s', (value) =>
    expect(service().roll(table, { mode: 'manual', values: [value] }).ok).toBe(
      false,
    ),
  );
  it('supports summed dice and modifiers', () => {
    const result = service().roll(
      {
        ...table,
        expression: { count: 2, sides: 6, modifier: -2 },
        entries: [{ id: 'a', min: 0, max: 10, text: 'A' }],
      },
      { mode: 'manual', values: [3, 4] },
    );
    expect(result.ok && result.value.roll.total).toBe(5);
  });
  it('rejects forged totals', () => {
    const roll = resolveDice(table.expression, [1], 'manual');
    if (!roll.ok) throw new Error('Invalid fixture');
    expect(resolveTable(table, { ...roll.value, total: 6 }).ok).toBe(false);
  });
  it('preserves snapshots after source edits', () => {
    const entry = { id: 'a', min: 1, max: 6, text: 'Original' };
    const result = service().roll(
      { ...table, entries: [entry] },
      { mode: 'manual', values: [1] },
    );
    entry.text = 'Changed';
    expect(result.ok && result.value.entry.text).toBe('Original');
  });
  it('validates all requests before randomness', () => {
    const engine = service([5]);
    expect(
      engine.rollMany([
        { table, dice: { mode: 'automatic' } },
        { table, dice: { mode: 'manual', values: [7] } },
      ]).ok,
    ).toBe(false);
    const result = engine.roll(table, { mode: 'automatic' });
    expect(result.ok && result.value.roll.total).toBe(5);
  });
  it('preserves request order', () => {
    const result = service([6]).rollMany([
      { table, dice: { mode: 'manual', values: [1] } },
      { table, dice: { mode: 'automatic' } },
    ]);
    expect(result.ok && result.value.map((item) => item.entry.id)).toEqual([
      'a',
      'b',
    ]);
  });
  it('propagates random source failure', () =>
    expect(service().roll(table, { mode: 'automatic' }).ok).toBe(false));
});
