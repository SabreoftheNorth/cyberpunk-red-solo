import type Dexie from 'dexie';

export function registerVersion4(database: Dexie): void {
  database.version(4).stores({
    chapters:
      'id, campaignId, status, position, createdAt, updatedAt, [campaignId+position]',
  });
}
