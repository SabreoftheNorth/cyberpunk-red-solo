import type { CampaignId, Timestamp } from '@domain/shared';
import { parseCampaignId, parseEntityId } from '@domain/shared';
import type { ChapterId } from '@domain/narrative/chapters';
import type { MissionId } from '@domain/narrative/missions';
import type { SceneId } from '@domain/narrative/scenes';
import type { CampaignRepositoryPort } from '@application/ports/campaign-repository.port';
import type { ChapterRepositoryPort } from '@application/ports/chapter-repository.port';
import type { MissionRepositoryPort } from '@application/ports/mission-repository.port';
import type { SceneRepositoryPort } from '@application/ports/scene-repository.port';
import type { SessionRepositoryPort } from '@application/ports/session-repository.port';
import type { TransactionPort } from '@application/ports/transaction.port';
import type { ClockPort } from '@application/ports/clock.port';
import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';
import type { ApplicationResult } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';
import type { Session } from '@domain/narrative/sessions';

export interface NarrativeSelection {
  readonly chapterId: ChapterId | null;
  readonly missionId: MissionId | null;
  readonly sceneId: SceneId | null;
}
export interface NarrativeSelectionRepository {
  get(campaignId: CampaignId): Promise<ApplicationResult<NarrativeSelection>>;
  set(
    campaignId: CampaignId,
    selection: NarrativeSelection,
    timestamp: Timestamp,
  ): Promise<ApplicationResult<void>>;
}
export const emptyNarrativeSelection: NarrativeSelection = {
  chapterId: null,
  missionId: null,
  sceneId: null,
};
export function parseNarrativeSelection(
  value: unknown,
): NarrativeSelection | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return null;
  const record = value as Record<string, unknown>;
  if (Object.keys(record).length !== 3) return null;
  const chapter =
    record.chapterId === null
      ? null
      : parseEntityId(record.chapterId, 'chapter');
  const mission =
    record.missionId === null
      ? null
      : parseEntityId(record.missionId, 'mission');
  const scene =
    record.sceneId === null ? null : parseEntityId(record.sceneId, 'scene');
  if (
    (chapter && !chapter.ok) ||
    (mission && !mission.ok) ||
    (scene && !scene.ok)
  )
    return null;
  return {
    chapterId: chapter?.value ?? null,
    missionId: mission?.value ?? null,
    sceneId: scene?.value ?? null,
  };
}
interface Dependencies {
  campaigns: CampaignRepositoryPort;
  chapters: ChapterRepositoryPort;
  missions: MissionRepositoryPort;
  scenes: SceneRepositoryPort;
  sessions: SessionRepositoryPort;
  transaction: TransactionPort;
  clock: ClockPort;
  narrativeSelection: NarrativeSelectionRepository;
}
export interface NarrativeWorkspace {
  readonly selection: NarrativeSelection;
  readonly activeSession: Session | null;
}
export class NarrativeWorkspaceService {
  constructor(private readonly deps: Dependencies) {}
  private async validate(
    campaignId: CampaignId,
    selection: NarrativeSelection,
  ): Promise<ApplicationResult<NarrativeSelection>> {
    const campaign = await this.deps.campaigns.getById(campaignId);
    if (!campaign.ok) return campaign;
    if (campaign.value.status === 'archived')
      return applicationFailure(
        createApplicationError('CONFLICT', 'Campaign is archived.'),
      );
    if (selection.chapterId) {
      const chapter = await this.deps.chapters.getById(
        campaignId,
        selection.chapterId,
      );
      if (!chapter.ok) return chapter;
    }
    if (selection.missionId) {
      const mission = await this.deps.missions.getById(
        campaignId,
        selection.missionId,
      );
      if (!mission.ok) return mission;
      if ((mission.value.chapterId ?? null) !== selection.chapterId)
        return applicationFailure(
          createApplicationError(
            'CONFLICT',
            'Mission does not match selected chapter.',
          ),
        );
    }
    if (selection.sceneId) {
      const scene = await this.deps.scenes.getById(
        campaignId,
        selection.sceneId,
      );
      if (!scene.ok) return scene;
      if ((scene.value.missionId ?? null) !== selection.missionId)
        return applicationFailure(
          createApplicationError(
            'CONFLICT',
            'Scene does not match selected mission.',
          ),
        );
    }
    return applicationSuccess(selection);
  }
  async get(
    campaignId: CampaignId,
  ): Promise<ApplicationResult<NarrativeWorkspace>> {
    const id = parseCampaignId(campaignId);
    if (!id.ok)
      return applicationFailure(
        createApplicationError(
          'VALIDATION_ERROR',
          'Invalid campaign identifier.',
        ),
      );
    return this.deps.transaction.run<NarrativeWorkspace>(async () => {
      const stored = await this.deps.narrativeSelection.get(id.value);
      if (!stored.ok) return stored;
      const selection = await this.validate(id.value, stored.value);
      if (!selection.ok) return selection;
      const sessions = await this.deps.sessions.listByCampaign(id.value);
      if (!sessions.ok) return sessions;
      return applicationSuccess({
        selection: selection.value,
        activeSession:
          sessions.value.find((s) => s.status === 'in-progress') ?? null,
      });
    });
  }
  async set(
    campaignId: CampaignId,
    selection: NarrativeSelection,
  ): Promise<ApplicationResult<NarrativeSelection>> {
    const id = parseCampaignId(campaignId);
    const parsed = parseNarrativeSelection(selection);
    if (!id.ok || !parsed)
      return applicationFailure(
        createApplicationError(
          'VALIDATION_ERROR',
          'Invalid narrative selection.',
        ),
      );
    return this.deps.transaction.run<NarrativeSelection>(async () => {
      const valid = await this.validate(id.value, parsed);
      if (!valid.ok) return valid;
      const saved = await this.deps.narrativeSelection.set(
        id.value,
        valid.value,
        this.deps.clock.now(),
      );
      if (!saved.ok) return saved;
      return valid;
    });
  }
}
