import type Dexie from 'dexie';

export function registerVersion5(database: Dexie): void {
  database.version(5).stores({
    missions:
      'id, campaignId, chapterId, status, category, origin, position, createdAt, updatedAt, [campaignId+position], [chapterId+position]',
  });
}
