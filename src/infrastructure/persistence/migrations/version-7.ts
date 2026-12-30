import type Dexie from 'dexie';

export function registerVersion7(database: Dexie): void {
  database.version(7).stores({
    scenes:
      'id, campaignId, missionId, status, position, createdAt, updatedAt, [campaignId+position], [missionId+position]',
  });
}
