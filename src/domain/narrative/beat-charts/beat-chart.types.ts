import type { CampaignId, EntityId, EntityMetadata } from '@domain/shared';
import type { RollOrigin } from '@domain/dice/index';
import type { MissionId } from '../missions';
import type { MissionDraftId, GenerationEvidence } from '../mission-builder';
import type { SceneId } from '../scenes';

export const BEAT_TYPES = [
  'hook',
  'development',
  'cliffhanger',
  'climax',
  'resolution',
] as const;
export type BeatType = (typeof BEAT_TYPES)[number];
export type MiddleBeat = 'development' | 'cliffhanger';
export type FirstMiddleDecision =
  | {
      readonly method: 'd6';
      readonly value: number;
      readonly origin: RollOrigin;
    }
  | { readonly method: 'coin'; readonly face: 'heads' | 'tails' };

export type BeatChartId = EntityId<'beat-chart'>;
export type BeatId = EntityId<'beat'>;
export type AlternativeId = EntityId<'beat-alternative'>;
export type ChartOwner =
  | { readonly kind: 'draft'; readonly id: MissionDraftId }
  | { readonly kind: 'mission'; readonly id: MissionId };

// The application binds a table role to the verified library revision.
// Other tables and Oracle prompts remain available as free inspiration.
export interface BeatLookup {
  readonly role: BeatType;
  readonly record: Extract<GenerationEvidence, { kind: 'table' }>;
}
export type AuthoredBeat = { readonly kind: 'authored'; readonly text: string };
export type TableBeat = { readonly kind: 'table'; readonly lookup: BeatLookup };
export type BeatSource =
  | AuthoredBeat
  | TableBeat
  | {
      readonly kind: 'inspired';
      readonly text: string;
      readonly evidence: readonly GenerationEvidence[];
    };
export interface BeatAlternative {
  readonly schemaVersion: 1;
  readonly id: AlternativeId;
  readonly source: BeatSource;
  readonly followUp: AuthoredBeat | TableBeat | null;
  readonly text: string;
  readonly outcome: string;
}

export type Placement =
  | { readonly mode: 'authored'; readonly type: BeatType }
  | {
      readonly mode: 'guided';
      readonly type: BeatType;
      readonly first?: FirstMiddleDecision;
    };
export interface Beat {
  readonly schemaVersion: 1;
  readonly id: BeatId;
  readonly placement: Placement;
  readonly alternatives: readonly BeatAlternative[];
  readonly selectedId: AlternativeId | null;
  readonly status: 'pending' | 'completed' | 'skipped';
  readonly notes: string;
  readonly sceneIds: readonly SceneId[];
}
export interface BeatChart extends EntityMetadata<'beat-chart'> {
  readonly schemaVersion: 1;
  readonly owner: ChartOwner;
  readonly campaignId: CampaignId | null;
  readonly currentId: BeatId | null;
  readonly beats: readonly Beat[];
}
