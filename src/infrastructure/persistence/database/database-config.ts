export const DATABASE_NAME = 'cyberpunk-red-solo';

export const DATABASE_VERSION = 8;

export const DATABASE_TABLES = {
  metadata: 'metadata',
  campaignEvents: 'campaignEvents',
  campaigns: 'campaigns',
  participants: 'participants',
  chapters: 'chapters',
  missions: 'missions',
  objectives: 'objectives',
  scenes: 'scenes',
  sessions: 'sessions',
} as const;

export type DatabaseTableName =
  (typeof DATABASE_TABLES)[keyof typeof DATABASE_TABLES];
