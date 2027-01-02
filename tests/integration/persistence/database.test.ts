import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createTestDatabase } from '../../fixtures/persistence-fixtures';

import { DATABASE_VERSION } from '@infrastructure/persistence/database/database-config';

import {
  openDatabase,
  closeDatabase,
  getDatabaseStatus,
} from '@infrastructure/persistence/database/database-lifecycle';

import { SoloDatabase } from '@infrastructure/persistence/database/solo-database';

import type { Timestamp } from '@domain/shared/timestamp';

let database: SoloDatabase;

beforeEach(() => {
  database = createTestDatabase();
});

afterEach(async () => {
  database.close();

  await database.delete();
});

describe('Database lifecycle', () => {
  it('opens the database', async () => {
    const result = await openDatabase(database);

    expect(result).toMatchObject({
      ok: true,
      value: {
        open: true,
        version: DATABASE_VERSION,
      },
    });
  });

  it('registers the expected tables', async () => {
    await database.open();

    expect(database.tables.map((table) => table.name).sort()).toEqual([
      'beatCharts',
      'campaignEvents',
      'campaigns',
      'chapters',
      'contentPacks',
      'metadata',
      'missionDrafts',
      'missionPreparations',
      'missions',
      'objectives',
      'participants',
      'rollHistory',
      'scenes',
      'sessions',
    ]);
  });

  it('reports closed database status', () => {
    expect(getDatabaseStatus(database).open).toBe(false);
  });

  it('closes an open database', async () => {
    await database.open();

    closeDatabase(database);

    expect(database.isOpen()).toBe(false);
  });

  it('supports repeated initialization', async () => {
    expect((await openDatabase(database)).ok).toBe(true);

    expect((await openDatabase(database)).ok).toBe(true);
  });

  it('retains data after closing and reopening', async () => {
    await database.open();

    const record = {
      key: 'test-key',
      value: 'persistent-value',
      updatedAt: '2026-01-01T00:00:00.000Z' as Timestamp,
    };

    await database.metadata.add(record);

    database.close();

    const reopened = new SoloDatabase(database.name);

    try {
      await reopened.open();

      expect(await reopened.metadata.get('test-key')).toEqual(record);
    } finally {
      reopened.close();
    }
  });
});
