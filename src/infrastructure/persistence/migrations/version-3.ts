import type Dexie from 'dexie';

export function registerVersion3(database: Dexie): void {
  database.version(3).stores({
    participants:
      'id, campaignId, status, participationType, createdAt, updatedAt, [campaignId+status]',
  });
}
