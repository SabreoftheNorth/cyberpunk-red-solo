import type { CampaignId, EntityMetadata } from '@domain/shared';
import type { MissionId } from '@domain/narrative/missions';
import type {
  DraftDetails,
  MissionDraft,
  MissionDraftId,
  ProposedObjective,
} from '@domain/narrative/mission-builder';
import type { BeatChart, ChartOwner } from '@domain/narrative/beat-charts';
import type { CampaignCommandDependencies } from '../commands/campaign-command-dependencies';
import type { ApplicationResult } from '../shared/application-result';
import type { OperationId } from '../shared/execution-context';
import type { MissionRepositoryPort } from '../ports/mission-repository.port';
import type { ObjectiveRepositoryPort } from '../ports/objective-repository.port';
import type { ChapterRepositoryPort } from '../ports/chapter-repository.port';
import type { SceneRepositoryPort } from '../ports/scene-repository.port';
import type { ContentLibrary } from '../tables/content-library.port';
import type { TableService } from '../tables/table-service';
import type { GameplayService } from '../gameplay/gameplay-service';
import type { OpenQuestionService } from '../oracle/open-question-service';

export type Scope = CampaignId | null;
export interface DraftKey {
  readonly campaignId: Scope;
  readonly id: MissionDraftId;
  readonly revision: number;
}
export type ChartStamp = Pick<BeatChart, 'id' | 'revision'>;
export interface Acceptance extends DraftKey {
  readonly campaignId: CampaignId;
  readonly chart: ChartStamp | null;
  readonly objectives: readonly ProposedObjective['id'][];
}
export interface Receipt {
  readonly operationId: OperationId;
  readonly request: Acceptance;
  readonly missionId: MissionId;
}
export interface DraftRecord {
  readonly draft: MissionDraft;
  readonly preparationRevision: number | null;
  readonly receipt: Receipt | null;
}
export type Supplement = Pick<
  DraftDetails,
  | 'employer'
  | 'missionType'
  | 'focus'
  | 'specifics'
  | 'complications'
  | 'twist'
  | 'rewardTerms'
  | 'difficulty'
  | 'ebPerPerson'
  | 'references'
>;
export interface MissionPreparation extends EntityMetadata<'mission-preparation'> {
  readonly schemaVersion: 1;
  readonly campaignId: CampaignId;
  readonly missionId: MissionId;
  readonly details: Supplement;
  readonly suggestions: MissionDraft['suggestions'];
}

type Read<T> = Promise<ApplicationResult<T>>;
// All writes join the caller's transaction. Null expected revision means
// insert only. Enforce unique mission and chart owner keys on transfer.
export interface PreparationRepository {
  draft(scope: Scope, id: MissionDraftId): Read<DraftRecord>;
  list(scope: Scope): Read<readonly DraftRecord[]>;
  preparation(
    campaign: CampaignId,
    mission: MissionId,
  ): Read<MissionPreparation | null>;
  chart(scope: Scope, owner: ChartOwner): Read<BeatChart | null>;
  saveDraft(row: DraftRecord, expected: number | null): Read<void>;
  savePreparation(row: MissionPreparation, expected: number | null): Read<void>;
  saveChart(chart: BeatChart, expected: number | null): Read<void>;
}
export interface PreparationDependencies extends CampaignCommandDependencies {
  readonly preparationStore: PreparationRepository;
  readonly missions: MissionRepositoryPort;
  readonly objectives: ObjectiveRepositoryPort;
  readonly chapters: ChapterRepositoryPort;
  readonly scenes: SceneRepositoryPort;
  readonly gameplay: GameplayService;
  readonly openQuestions: OpenQuestionService;
  readonly tableLibrary: ContentLibrary;
  readonly tableService: TableService;
}
