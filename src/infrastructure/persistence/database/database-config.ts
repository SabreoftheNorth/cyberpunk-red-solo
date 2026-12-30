export const DATABASE_NAME = 'cyberpunk-red-solo';

export const DATABASE_VERSION = 2;

export const DATABASE_TABLES = {
  metadata: 'metadata',
  campaignEvents: 'campaignEvents',
  campaigns: 'campaigns',
} as const;

export type DatabaseTableName =
  (typeof DATABASE_TABLES)[keyof typeof DATABASE_TABLES];
