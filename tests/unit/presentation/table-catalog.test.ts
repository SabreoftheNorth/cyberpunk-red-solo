import { it, expect } from 'vitest';
import {
  promptPreset,
  notation,
} from '@presentation/features/gameplay/table-catalog';
import { TableLibrary } from '@infrastructure/content/table-library';

function catalog(sides: number) {
  const library = new TableLibrary();
  const tables = ['adjectives', 'verbs', 'nouns'].map((role) => ({
    id: 'spm.' + role,
    version: 1,
    title: 'Synthetic ' + role,
    category: 'Example',
    source: 'Synthetic test fixture',
    expression: { count: 1, sides, modifier: 0 },
    entries: [{ id: 'e', min: 1, max: sides, text: 'Synthetic' }],
  }));
  expect(
    library.importJson(
      JSON.stringify({
        schemaVersion: 1,
        id: 'spm.private',
        title: 'Test',
        version: 1,
        classification: 'official',
        tables,
      }),
    ).ok,
  ).toBe(true);
  return library.catalog();
}
it('maps the private trio explicitly by ID in role order and rejects d6 or incomplete sets', () => {
  const list = catalog(100);
  expect(promptPreset(list, 'spm.private')?.map((p) => p.tableId)).toEqual([
    'spm.verbs',
    'spm.nouns',
    'spm.adjectives',
  ]);
  expect(promptPreset(catalog(6), 'spm.private')).toBeNull();
  expect(promptPreset(list.slice(1), 'spm.private')).toBeNull();
  expect(promptPreset(list, 'missing')).toBeNull();
  expect(Object.isFrozen(list[0]?.definition.expression)).toBe(true);
  expect(list[0]?.definition).not.toHaveProperty('entries');
});
it('displays signed modifiers and multiple dice', () => {
  expect(notation({ count: 2, sides: 6, modifier: -2 })).toBe('2d6-2');
  expect(notation({ count: 1, sides: 10, modifier: 1 })).toBe('1d10+1');
});
