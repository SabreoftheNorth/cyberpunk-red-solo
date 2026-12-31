export const DATABASE_NAME = 'cyberpunk-red-solo';

export const DATABASE_VERSION = 9;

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
  rollHistory: 'rollHistory',
} as const;

export type DatabaseTableName =
  (typeof DATABASE_TABLES)[keyof typeof DATABASE_TABLES];
