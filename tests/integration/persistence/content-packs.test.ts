import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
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
const table = {
  id: 'sample',
  version: 1,
  title: 'Sample',
  category: 'Test',
  source: 'Synthetic',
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
describe('Persistent content packs', () => {
  it('upgrades version nine and preserves metadata and roll history indexes', async () => {
    const name = `pack-migration-${crypto.randomUUID()}`;
    const legacy = new Dexie(name);
    registerVersion1(legacy);
    registerVersion2(legacy);
    registerVersion3(legacy);
    registerVersion4(legacy);
    registerVersion5(legacy);
    registerVersion6(legacy);
    registerVersion7(legacy);
    registerVersion8(legacy);
    registerVersion9(legacy);
    const deps = createDependencies(name);
    try {
      await legacy.open();
      const row = {
        key: 'fixture',
        value: 'preserved',
        updatedAt: deps.clock.now(),
      };
      await legacy.table('metadata').add(row);
      const indexes = legacy.tables.map(
        (t) => [t.name, t.schema.indexes.map((i) => i.name).sort()] as const,
      );
      legacy.close();
      await deps.database.open();
      expect(deps.database.verno).toBe(10);
      expect(await deps.database.metadata.get(row.key)).toEqual(row);
      for (const [name, keys] of indexes)
        expect(
          deps.database
            .table(name)
            .schema.indexes.map((i) => i.name)
            .sort(),
        ).toEqual(keys);
      expect(await deps.database.contentPacks.count()).toBe(0);
    } finally {
      legacy.close();
      await deps.database.delete();
    }
  });
  it('restores imported packs and rejects collisions without partial writes', async () => {
    const deps = createDependencies(`pack-${crypto.randomUUID()}`);
    const reopened = createDependencies(deps.database.name);
    try {
      await deps.database.open();
      expect(
        (await deps.contentPersistence.importJson(JSON.stringify(pack))).ok,
      ).toBe(true);
      expect(
        (
          await deps.contentPersistence.importJson(
            JSON.stringify({
              ...pack,
              id: 'other',
              tables: [{ ...table, id: 'new' }, table],
            }),
          )
        ).ok,
      ).toBe(false);
      expect(await deps.database.contentPacks.count()).toBe(1);
      expect(deps.tableLibrary.get('new')).toBeUndefined();
      deps.database.close();
      await reopened.database.open();
      expect((await reopened.contentPersistence.restore()).ok).toBe(true);
      expect((await reopened.contentPersistence.restore()).ok).toBe(true);
      expect(reopened.tableLibrary.get('sample')?.definition).toEqual(table);
    } finally {
      deps.database.close();
      await reopened.database.delete();
    }
  });
  it('reports corrupt storage without deleting it', async () => {
    const deps = createDependencies(`pack-${crypto.randomUUID()}`);
    try {
      await deps.database.open();
      await deps.database.contentPacks.add({ id: 'broken', text: '{' });
      expect((await deps.contentPersistence.restore()).ok).toBe(false);
      expect(await deps.database.contentPacks.count()).toBe(1);
      expect(deps.tableLibrary.search()).toEqual([]);
    } finally {
      await deps.database.delete();
    }
  });
});
it('identifies malformed JSON without deleting either row or replacing the last valid library', async () => {
  const deps = createDependencies('pack-inspection-' + crypto.randomUUID());
  try {
    const good = { id: pack.id, text: JSON.stringify(pack) };
    const damaged = { id: 'malformed', text: '{' };
    expect((await deps.contentPersistence.importJson(good.text)).ok).toBe(true);
    await deps.database.contentPacks.add(damaged);
    const restore = await deps.contentPersistence.restore();
    expect(restore).toMatchObject({
      ok: false,
      error: {
        code: 'PERSISTENCE_ERROR',
        message: expect.stringContaining(damaged.id),
      },
    });
    expect(deps.tableLibrary.get('sample')?.definition).toEqual(table);
    expect(await deps.database.contentPacks.toArray()).toEqual([good, damaged]);
  } finally {
    await deps.database.delete();
  }
});
