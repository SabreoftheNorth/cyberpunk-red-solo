import type Dexie from 'dexie';
export function registerVersion8(database: Dexie): void {
  database.version(8).stores({
    sessions:
      'id, campaignId, status, number, createdAt, updatedAt, &[campaignId+number], [campaignId+status]',
  });
}
