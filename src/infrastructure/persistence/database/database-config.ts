export const DATABASE_NAME = 'cyberpunk-red-solo';

export const DATABASE_VERSION = 1;

export const DATABASE_TABLES = {
  metadata: 'metadata',
  campaignEvents: 'campaignEvents',
} as const;

export type DatabaseTableName =
  (typeof DATABASE_TABLES)[keyof typeof DATABASE_TABLES];
