export const CAMPAIGN_APPROACHES = ['authored', 'emergent', 'hybrid'] as const;

export const CAMPAIGN_NON_ARCHIVED_STATUSES = [
  'draft',
  'active',
  'paused',
  'completed',
] as const;

export const CAMPAIGN_STATUSES = [
  ...CAMPAIGN_NON_ARCHIVED_STATUSES,
  'archived',
] as const;

export const CAMPAIGN_LIMITS = {
  name: 120,
  description: 10_000,
  setting: 200,
  startingLocation: 200,
  notes: 50_000,
  minSettingYear: 1,
  maxSettingYear: 9999,
} as const;
