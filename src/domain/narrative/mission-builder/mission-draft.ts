import { snapshot } from '../snapshot';
import {
  createDomainError,
  createEntityMetadata,
  failure,
  reviseEntityMetadata,
  success,
} from '@domain/shared';
import type { CampaignId, Result, Timestamp } from '@domain/shared';
import { validateMission } from '../missions';
import type { Mission } from '../missions';
import { suggestionFields } from './mission-draft.types';
import type {
  DraftDetails,
  DraftSuggestion,
  MissionDifficulty,
  MissionDraft,
  MissionDraftId,
  SuggestionId,
  SuggestionInput,
} from './mission-draft.types';
import { validateMissionDraft, invalid } from './validation';

// Core Rulebook, Pay for Job, printed p. 381. Guidance never sets agreed terms.
const guidance = { easy: 500, typical: 1000, dangerous: 2000 } as const;
export function suggestedEbPerPerson(
  difficulty: MissionDifficulty,
): Result<number> {
  return Object.hasOwn(guidance, difficulty)
    ? success(guidance[difficulty])
    : invalid('Unknown job difficulty.');
}

function checked(draft: MissionDraft): Result<MissionDraft> {
  const result = validateMissionDraft(draft);
  return result.ok ? success(snapshot(result.value)) : result;
}

export function createMissionDraft(
  id: MissionDraftId,
  campaignId: CampaignId | null,
  at: Timestamp,
  mission?: Mission,
): Result<MissionDraft> {
  const meta = createEntityMetadata(id, at);
  if (!meta.ok) return meta;
  if (mission) {
    const valid = validateMission(mission);
    if (!valid.ok) return valid;
    if (mission.campaignId !== campaignId)
      return failure(
        createDomainError(
          'CAMPAIGN_MISMATCH',
          'Mission belongs to another scope.',
        ),
      );
  }
  return checked({
    ...meta.value,
    schemaVersion: 1,
    campaignId,
    target: mission
      ? { missionId: mission.id, baseRevision: mission.revision }
      : null,
    origin: mission?.origin ?? 'authored',
    details: {
      title: mission?.title ?? '',
      summary: mission?.description ?? '',
      chapterId: mission?.chapterId ?? null,
      category: mission?.category ?? null,
      notes: mission?.notes ?? '',
      employer: '',
      missionType: '',
      focus: '',
      specifics: '',
      complications: '',
      twist: '',
      difficulty: null,
      ebPerPerson: null,
      rewardTerms: '',
      objectives: [],
      references: [],
    },
    suggestions: [],
  });
}
function revise(
  draft: MissionDraft,
  at: Timestamp,
  changes: Partial<Pick<MissionDraft, 'details' | 'suggestions' | 'origin'>>,
) {
  const meta = reviseEntityMetadata(draft, at);
  if (!meta.ok) return meta;
  return checked({ ...draft, ...meta.value, ...changes });
}

// Explicit player edits apply only to preparation data. Arrays are ordered proposals.
export function editMissionDraft(
  draft: MissionDraft,
  changes: Partial<DraftDetails>,
  at: Timestamp,
): Result<MissionDraft> {
  const valid = validateMissionDraft(draft);
  if (!valid.ok) return valid;
  if (
    !changes ||
    !Object.keys(changes).length ||
    Object.keys(changes).some((k) => !Object.hasOwn(draft.details, k))
  )
    return invalid('Expected editable draft fields.');
  const authored = (Object.keys(changes) as (keyof DraftDetails)[]).some(
    (k) =>
      k !== 'chapterId' && k !== 'category' && changes[k] !== draft.details[k],
  );
  return revise(draft, at, {
    details: { ...draft.details, ...changes },
    origin: authored && draft.origin === 'generated' ? 'mixed' : draft.origin,
  });
}
export function offerSuggestion(
  draft: MissionDraft,
  input: SuggestionInput,
  at: Timestamp,
): Result<MissionDraft> {
  const valid = validateMissionDraft(draft);
  if (!valid.ok) return valid;
  if (
    !input ||
    !Array.isArray(input.evidence) ||
    input.evidence.some((e) => !e || e.campaignId !== draft.campaignId)
  )
    return invalid('Use evidence from the current scope.');
  const suggestion: DraftSuggestion = {
    id: input.id,
    field: input.field,
    original: input.original,
    evidence: input.evidence,
    text: input.original,
    decision: 'pending',
  };
  return revise(draft, at, { suggestions: [...draft.suggestions, suggestion] });
}

export type SuggestionAction =
  | { readonly type: 'modify'; readonly text: string }
  | { readonly type: 'reject' }
  | { readonly type: 'use'; readonly replaceExpected?: string };

export function reviewSuggestion(
  draft: MissionDraft,
  id: SuggestionId,
  action: SuggestionAction,
  at: Timestamp,
): Result<MissionDraft> {
  const valid = validateMissionDraft(draft);
  if (!valid.ok) return valid;
  const s = draft.suggestions.find((item) => item.id === id);
  if (!s || s.decision !== 'pending')
    return failure(
      createDomainError('INVALID_STATE', 'Choose a pending suggestion.'),
    );
  function replace(next: DraftSuggestion) {
    return draft.suggestions.map((item) => (item.id === id ? next : item));
  }
  switch (action.type) {
    case 'modify':
      return revise(draft, at, {
        suggestions: replace({ ...s, text: action.text }),
      });
    case 'reject':
      return revise(draft, at, {
        suggestions: replace({ ...s, decision: 'rejected' }),
      });
    case 'use': {
      const d = draft.details;
      const previous = d[s.field];
      if (
        (previous !== '' || action.replaceExpected !== undefined) &&
        previous !== action.replaceExpected
      )
        return failure(
          createDomainError(
            'CONFLICT',
            'Confirm replacement against the current draft text.',
          ),
        );
      const hasAuthoredDetails =
        draft.origin === 'authored' &&
        (suggestionFields.some((k) => d[k] !== '') ||
          d.objectives.length > 0 ||
          d.references.length > 0 ||
          d.ebPerPerson !== null ||
          d.difficulty !== null);
      const mixed =
        draft.origin === 'mixed' || hasAuthoredDetails || s.text !== s.original;
      return revise(draft, at, {
        details: { ...d, [s.field]: s.text },
        origin: mixed ? 'mixed' : 'generated',
        suggestions: replace({ ...s, decision: 'used' }),
      });
    }
    default:
      return invalid('Unknown suggestion action.');
  }
}
