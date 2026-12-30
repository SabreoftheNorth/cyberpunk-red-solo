import type Dexie from 'dexie';

export function registerVersion6(database: Dexie): void {
  database.version(6).stores({
    objectives:
      'id, campaignId, missionId, status, position, createdAt, updatedAt, [campaignId+position], [missionId+position]',
  });
}
