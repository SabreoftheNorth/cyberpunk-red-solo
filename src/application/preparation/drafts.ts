import { createEntityMetadata, validateEntityMetadata } from '@domain/shared';
import type { CampaignId } from '@domain/shared';
import {
  createMissionDraft,
  editMissionDraft,
  offerSuggestion,
  reviewSuggestion,
  validateMissionDraft,
} from '@domain/narrative/mission-builder';
import type {
  DraftDetails,
  MissionDraftId,
  SuggestionField,
  SuggestionId,
  SuggestionAction,
  MissionDraft,
} from '@domain/narrative/mission-builder';
import type { MissionId } from '@domain/narrative/missions';
import type { BeatChart, BeatId } from '@domain/narrative/beat-charts';
import { snapshot } from '@domain/narrative/snapshot';
import { lastStep } from '../tables/resolution';
import type { RollId } from '../gameplay/roll-history';
import {
  atomic,
  attempt,
  chartRow,
  checkScope,
  domain,
  draftRow,
  evidence,
  fail,
  read,
  writableDraft,
} from './operations';
import type {
  DraftKey,
  PreparationDependencies,
  Scope,
  ChartStamp,
  DraftRecord,
} from './contracts';
import { saveChart } from './charts';
import type { ExecutionContext } from '../shared/execution-context';

export type DraftCommand =
  | { type: 'edit'; changes: Partial<DraftDetails> }
  | {
      type: 'offer';
      field: SuggestionField;
      rollIds: readonly RollId[];
    }
  | { type: 'review'; id: SuggestionId; action: SuggestionAction };

export async function checkChapter(
  d: PreparationDependencies,
  draft: MissionDraft,
) {
  const id = draft.details.chapterId;
  if (id && draft.campaignId) {
    const chapter = read(await d.chapters.getById(draft.campaignId, id));
    if (chapter.id !== id || chapter.campaignId !== draft.campaignId)
      fail('Chapter belongs to another scope.');
  }
}
export async function supplement(
  d: PreparationDependencies,
  campaign: CampaignId,
  mission: MissionId,
) {
  const p = read(await d.preparationStore.preparation(campaign, mission));
  if (
    p &&
    (p.schemaVersion !== 1 ||
      p.campaignId !== campaign ||
      p.missionId !== mission ||
      !validateEntityMetadata(p).ok)
  )
    fail('Invalid mission preparation.', 'PERSISTENCE_ERROR');
  return p;
}
export function checkStamp(
  chart: BeatChart | null,
  expected: ChartStamp | null,
) {
  if (
    chart === null
      ? expected !== null
      : chart.id !== expected?.id || chart.revision !== expected.revision
  )
    fail('Chart changed. Review before proceeding.', 'CONFLICT');
}

function copyChart(
  d: PreparationDependencies,
  c: BeatChart,
  campaignId: CampaignId,
  id: MissionDraftId,
): BeatChart {
  const meta = domain(
    createEntityMetadata(d.ids.generate('beat-chart'), d.clock.now()),
  );
  let currentId: BeatId | null = null;
  const beats = c.beats.map((b) => {
    const beatId = d.ids.generate('beat');
    if (b.id === c.currentId) currentId = beatId;
    const alternatives = b.alternatives.map((a) => ({
      ...a,
      id: d.ids.generate('beat-alternative'),
    }));
    const selectedId =
      alternatives[b.alternatives.findIndex((a) => a.id === b.selectedId)]
        ?.id ?? null;
    return { ...b, id: beatId, alternatives, selectedId };
  });
  return snapshot({
    ...c,
    ...meta,
    owner: { kind: 'draft', id },
    campaignId,
    currentId,
    beats,
  });
}

export class DraftService {
  constructor(private readonly d: PreparationDependencies) {}
  list(scope: Scope) {
    return attempt(async () => {
      await checkScope(this.d, scope, false);
      const rows = read(await this.d.preparationStore.list(scope));
      for (const row of rows) {
        domain(validateMissionDraft(row.draft));
        if (row.draft.campaignId !== scope) fail('Draft scope mismatch.');
      }
      return rows;
    });
  }
  get(scope: Scope, id: MissionDraftId) {
    return attempt(async () => {
      await checkScope(this.d, scope, false);
      return draftRow(this.d, scope, id);
    });
  }
  preparation(campaign: CampaignId, mission: MissionId) {
    return attempt(async () => {
      await checkScope(this.d, campaign, false);
      read(await this.d.missions.getById(campaign, mission));
      return supplement(this.d, campaign, mission);
    });
  }
  create(scope: Scope, target?: MissionId) {
    const d = this.d;
    return atomic(d, async () => {
      await checkScope(d, scope);
      if (target !== undefined && !scope)
        fail('Select a campaign to edit a mission.');
      const mission =
        target !== undefined && scope
          ? read(await d.missions.getById(scope, target))
          : undefined;
      const base = domain(
        createMissionDraft(
          d.ids.generate('mission-draft'),
          scope,
          d.clock.now(),
          mission,
        ),
      );
      const p =
        mission && scope ? await supplement(d, scope, mission.id) : null;
      const draft = p
        ? snapshot(
            domain(
              validateMissionDraft({
                ...base,
                details: { ...base.details, ...p.details },
                suggestions: p.suggestions,
              }),
            ),
          )
        : base;
      read(
        await d.preparationStore.saveDraft(
          { draft, preparationRevision: p?.revision ?? null, receipt: null },
          null,
        ),
      );
      return draft;
    });
  }
  // One player confirmation applies the saved observation and its reviewed wording.
  apply(
    input: DraftKey,
    field: SuggestionField,
    rollIds: readonly RollId[],
    text: string,
    expected: string,
  ) {
    const ids = [...rollIds];
    const { id, revision, campaignId } = input;
    return atomic(this.d, async () => {
      const joined = new DraftService({
        ...this.d,
        transaction: { run: (work) => work() },
      });
      let draft = read(
        await joined.change(
          { id, revision, campaignId },
          { type: 'offer', field, rollIds: ids },
        ),
      );
      const suggestion = draft.suggestions.at(-1);
      if (!suggestion) fail('No suggestion to apply.');
      if (suggestion.original !== text)
        draft = read(
          await joined.change(draft, {
            type: 'review',
            id: suggestion.id,
            action: { type: 'modify', text },
          }),
        );
      return read(
        await joined.change(draft, {
          type: 'review',
          id: suggestion.id,
          action: { type: 'use', replaceExpected: expected },
        }),
      );
    });
  }
  change(input: DraftKey, command: DraftCommand) {
    const { campaignId, id, revision } = input;
    const key = { campaignId, id, revision };
    const cmd = snapshot(command);
    const d = this.d;
    return atomic(d, async () => {
      const row = await writableDraft(d, key);
      const at = d.clock.now();
      let draft: MissionDraft;
      switch (cmd.type) {
        case 'edit':
          draft = domain(editMissionDraft(row.draft, cmd.changes, at));
          break;
        case 'review':
          draft = domain(reviewSuggestion(row.draft, cmd.id, cmd.action, at));
          break;
        case 'offer': {
          const records = await evidence(d, key.campaignId, cmd.rollIds);
          const original = records
            .map((r) =>
              r.kind === 'table'
                ? lastStep(r.result).entry.text
                : r.kind === 'closed'
                  ? r.result.outcome
                  : r.result.prompts
                      .map((p) => {
                        const a = p.attempts.at(-1);
                        return a ? lastStep(a).entry.text : '';
                      })
                      .join(' · '),
            )
            .join('\n');
          draft = domain(
            offerSuggestion(
              row.draft,
              {
                field: cmd.field,
                id: d.ids.generate('mission-suggestion'),
                original,
                evidence: records,
              },
              at,
            ),
          );
          break;
        }
        default:
          fail('Unknown draft operation.');
      }
      await checkChapter(d, draft);
      read(await d.preparationStore.saveDraft({ ...row, draft }, key.revision));
      return draft;
    });
  }
  copyStandalone(
    input: DraftKey,
    stamp: ChartStamp | null,
    campaignId: CampaignId,
    context: ExecutionContext,
  ) {
    const d = this.d;
    const { campaignId: scope, id, revision } = input;
    const key = { campaignId: scope, id, revision };
    const chart = stamp && { id: stamp.id, revision: stamp.revision };
    return atomic(d, async () => {
      if (key.campaignId !== null || !campaignId)
        fail('Copy a standalone draft to a campaign.');
      await checkScope(d, campaignId);
      const { draft: source } = await writableDraft(d, key);
      const c = await chartRow(d, null, { kind: 'draft', id: key.id });
      checkStamp(c, chart);
      const base = domain(
        createMissionDraft(
          d.ids.generate('mission-draft'),
          campaignId,
          d.clock.now(),
        ),
      );
      const draft = snapshot(
        domain(
          validateMissionDraft({
            ...base,
            origin: source.origin,
            details: {
              ...source.details,
              objectives: source.details.objectives.map((o) => ({
                ...o,
                id: d.ids.generate('proposed-objective'),
              })),
              references: source.details.references.map((r) => ({
                ...r,
                id: d.ids.generate('local-reference'),
              })),
            },
            suggestions: source.suggestions.map((s) => ({
              ...s,
              id: d.ids.generate('mission-suggestion'),
            })),
          }),
        ),
      );
      const row: DraftRecord = {
        draft,
        receipt: null,
        preparationRevision: null,
      };
      read(await d.preparationStore.saveDraft(row, null));
      if (c)
        await saveChart(
          d,
          copyChart(d, c, campaignId, draft.id),
          null,
          context,
        );
      return draft;
    });
  }
}
