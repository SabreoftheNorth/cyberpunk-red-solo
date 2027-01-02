import type {
  DraftRecord,
  MissionPreparation,
  Scope,
  Supplement,
} from '@application/preparation';
import { isValidEntityId, validateEntityMetadata } from '@domain/shared';
import {
  validateDraftDetails,
  validateMissionDraft,
  validateSuggestions,
} from '@domain/narrative/mission-builder';
import { validateBeatChart } from '@domain/narrative/beat-charts';
import type { BeatChart } from '@domain/narrative/beat-charts';

export interface StoredDraft extends DraftRecord {
  readonly scopeKey: string;
}

export const scopeKey = (scope: Scope) =>
  scope === null ? 'standalone' : 'campaign:' + scope;
const revision = (n: number) => Number.isSafeInteger(n) && n > 0;

export function validDraft(row: StoredDraft): boolean {
  const { draft, receipt, preparationRevision } = row;
  if (
    !validateMissionDraft(draft).ok ||
    row.scopeKey !== scopeKey(draft.campaignId)
  )
    return false;
  if (
    preparationRevision !== null &&
    (!draft.target || !revision(preparationRevision))
  )
    return false;
  if (receipt === null) return true;
  const { request, missionId, operationId } = receipt;
  const { chart, objectives } = request;
  return (
    draft.campaignId !== null &&
    isValidEntityId(operationId) &&
    isValidEntityId(missionId) &&
    (!draft.target || draft.target.missionId === missionId) &&
    request.campaignId === draft.campaignId &&
    request.id === draft.id &&
    revision(request.revision) &&
    request.revision === draft.revision - 1 &&
    (chart === null ||
      (isValidEntityId(chart.id) && revision(chart.revision))) &&
    Array.isArray(objectives) &&
    new Set(objectives).size === objectives.length &&
    objectives.every((id) => draft.details.objectives.some((o) => o.id === id))
  );
}

// Only supplemental fields may be merged back into a mission editor.
const fields: readonly (keyof Supplement)[] = [
  'employer',
  'missionType',
  'focus',
  'specifics',
  'complications',
  'twist',
  'rewardTerms',
  'difficulty',
  'ebPerPerson',
  'references',
];
export function validPreparation(row: MissionPreparation): boolean {
  return (
    row.schemaVersion === 1 &&
    validateEntityMetadata(row).ok &&
    isValidEntityId(row.campaignId) &&
    isValidEntityId(row.missionId) &&
    Object.keys(row.details).length === fields.length &&
    fields.every((k) => Object.hasOwn(row.details, k)) &&
    validateDraftDetails({
      ...row.details,
      title: '',
      summary: '',
      notes: '',
      category: null,
      chapterId: null,
      objectives: [],
    }).ok &&
    validateSuggestions(row).ok
  );
}
export const validChart = (chart: BeatChart) => validateBeatChart(chart).ok;
