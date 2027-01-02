import type {
  CampaignId,
  EntityId,
  EntityMetadata,
  Timestamp,
} from '@domain/shared';
import type { Resolution, OpenQuestionResult } from '@domain/tables/snapshots';
import type { ClosedQuestionResult } from '@domain/oracle/index';
import type { MissionId, MissionCategory, MissionOrigin } from '../missions';
import type { ChapterId } from '../chapters';
import type { ObjectiveDetails } from '../objectives';

export type MissionDraftId = EntityId<'mission-draft'>;
export type SuggestionId = EntityId<'mission-suggestion'>;
export type MissionDifficulty = 'easy' | 'typical' | 'dangerous';
export type ProposedObjective = Pick<
  ObjectiveDetails,
  'title' | 'description' | 'required'
> & {
  readonly id: EntityId<'proposed-objective'>;
};
export interface LocalReference {
  readonly id: EntityId<'local-reference'>;
  readonly kind: 'npc' | 'faction' | 'location';
  readonly name: string;
  readonly notes: string;
}

export const suggestionFields = [
  'title',
  'summary',
  'employer',
  'missionType',
  'focus',
  'specifics',
  'complications',
  'twist',
  'notes',
  'rewardTerms',
] as const;
export type SuggestionField = (typeof suggestionFields)[number];
export type DraftDetails = Readonly<Record<SuggestionField, string>> & {
  readonly category: MissionCategory | null;
  readonly chapterId: ChapterId | null;
  readonly difficulty: MissionDifficulty | null;
  readonly ebPerPerson: number | null;
  readonly objectives: readonly ProposedObjective[];
  readonly references: readonly LocalReference[];
};

// A snapshot of what the player saw. History edits never change this copy.
export type GenerationEvidence = {
  readonly id: EntityId<'roll'>;
  readonly occurredAt: Timestamp;
  readonly campaignId: CampaignId | null;
  readonly schemaVersion: 1 | 2;
  readonly interpretation?: string;
  readonly suggestion?: string;
  readonly disposition?: 'Kept' | 'Passed';
} & (
  | { readonly kind: 'table'; readonly result: Resolution }
  | { readonly kind: 'open'; readonly result: OpenQuestionResult }
  | { readonly kind: 'closed'; readonly result: ClosedQuestionResult }
);

export interface SuggestionInput {
  readonly id: SuggestionId;
  readonly field: SuggestionField;
  readonly original: string;
  readonly evidence: readonly GenerationEvidence[];
}
export type DraftSuggestion = SuggestionInput & {
  readonly text: string;
  readonly decision: 'pending' | 'used' | 'rejected';
};

export interface MissionDraft extends EntityMetadata<'mission-draft'> {
  readonly schemaVersion: 1;
  readonly campaignId: CampaignId | null;
  readonly target: {
    readonly missionId: MissionId;
    readonly baseRevision: number;
  } | null;
  readonly origin: MissionOrigin;
  readonly details: DraftDetails;
  readonly suggestions: readonly DraftSuggestion[];
}
