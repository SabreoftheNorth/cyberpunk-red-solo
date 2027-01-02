export const DATABASE_NAME = 'cyberpunk-red-solo';

export const DATABASE_VERSION = 12;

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
  missionDrafts: 'missionDrafts',
  missionPreparations: 'missionPreparations',
  beatCharts: 'beatCharts',
  contentPacks: 'contentPacks',
} as const;

export type DatabaseTableName =
  (typeof DATABASE_TABLES)[keyof typeof DATABASE_TABLES];
