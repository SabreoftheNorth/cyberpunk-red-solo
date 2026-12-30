import type Dexie from 'dexie';

export function registerVersion1(database: Dexie): void {
  database.version(1).stores({
    metadata: 'key',

    campaignEvents:
      'id, campaignId, operationId, occurredAt, [campaignId+occurredAt]',
  });
}
