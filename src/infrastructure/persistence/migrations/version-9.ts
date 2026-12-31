import type Dexie from 'dexie';
export function registerVersion9(database: Dexie): void {
  database
    .version(9)
    .stores({ rollHistory: 'id, campaignId, occurredAt, kind' });
}
