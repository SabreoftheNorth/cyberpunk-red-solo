import type Dexie from 'dexie';

export function registerVersion2(database: Dexie): void {
  database.version(2).stores({
    campaigns: 'id, status, approach, createdAt, updatedAt',
  });
}
