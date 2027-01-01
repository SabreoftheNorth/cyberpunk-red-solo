import { describe, expect, it } from 'vitest';
import { TableLibrary } from '@infrastructure/content/table-library';
const table = {
  id: 'sample',
  version: 1,
  title: 'Sample table',
  category: 'Test',
  source: 'Synthetic fixture',
  expression: { count: 1, sides: 6, modifier: 0 },
  entries: [{ id: 'a', min: 1, max: 6, text: 'Example' }],
};
const pack = {
  schemaVersion: 1,
  id: 'fixture',
  version: 1,
  title: 'Fixture',
  classification: 'custom',
  tables: [table],
};
describe('Content library', () => {
  it('imports and retrieves a validated table', () => {
    const library = new TableLibrary();
    expect(library.importJson(JSON.stringify(pack))).toEqual({
      ok: true,
      value: 1,
    });
    expect(library.get('sample')?.definition).toEqual(table);
    expect(library.get('sample')?.classification).toBe('custom');
  });
  it('searches and filters', () => {
    const library = new TableLibrary();
    library.importJson(JSON.stringify(pack));
    expect(library.search(' SAMPLE ', 'Test')).toHaveLength(1);
    expect(library.search('missing')).toHaveLength(0);
    expect(library.search('', 'Other')).toHaveLength(0);
    expect(library.categories()).toEqual(['Test']);
  });
  it.each([
    '{',
    'null',
    '{}',
    JSON.stringify({ ...pack, schemaVersion: 2 }),
    JSON.stringify({ ...pack, tables: [{ ...table, entries: [] }] }),
    JSON.stringify({ ...pack, tables: [table, table] }),
    JSON.stringify({ ...pack, classification: 'unknown' }),
  ])('rejects invalid input %s', (text) => {
    const library = new TableLibrary();
    expect(library.importJson(text).ok).toBe(false);
    expect(library.search()).toEqual([]);
  });
  it('rejects collisions atomically', () => {
    const library = new TableLibrary();
    library.importJson(JSON.stringify(pack));
    expect(
      library.importJson(
        JSON.stringify({
          ...pack,
          id: 'other',
          tables: [{ ...table, id: 'new' }, table],
        }),
      ).ok,
    ).toBe(false);
    expect(library.get('new')).toBeUndefined();
    expect(library.importJson(JSON.stringify(pack)).ok).toBe(false);
    expect(library.search()).toHaveLength(1);
  });
  it('returns independent snapshots', () => {
    const library = new TableLibrary();
    library.importJson(JSON.stringify(pack));
    const first = library.get('sample');
    expect(first).toBeDefined();
    expect(first).not.toBe(library.get('sample'));
    expect(first?.definition.entries).not.toBe(
      library.get('sample')?.definition.entries,
    );
  });
});

it.each(['sample', 'missing'])(
  'rejects unsupported reference %s atomically instead of treating it as plain text',
  (target) => {
    const library = new TableLibrary();
    const linked = {
      ...table,
      entries: table.entries.map((entry) => ({ ...entry, tableId: target })),
    };
    expect(
      library.importJson(
        JSON.stringify({
          ...pack,
          tables: [{ ...table, id: 'independent' }, linked],
        }),
      ).ok,
    ).toBe(false);
    expect(library.catalog()).toHaveLength(0);
    expect(library.importJson(JSON.stringify(pack)).ok).toBe(true);
  },
);
