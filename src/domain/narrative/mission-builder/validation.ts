import {
  createDomainError,
  failure,
  isValidEntityId,
  success,
  validateEntityMetadata,
  validateText,
} from '@domain/shared';
import type { Result } from '@domain/shared';
import {
  MISSION_CATEGORIES,
  MISSION_LIMITS,
  MISSION_ORIGINS,
} from '../missions';
import { OBJECTIVE_LIMITS } from '../objectives';
import { SCENE_LIMITS } from '../scenes';
import { validEvidence } from './evidence';
import { suggestionFields } from './mission-draft.types';
import type { MissionDraft, DraftDetails } from './mission-draft.types';

export const invalid = (message: string) =>
  failure(createDomainError('VALIDATION_ERROR', message));
function text(value: unknown, max: number, required = false) {
  return (
    typeof value === 'string' &&
    value.length <= max &&
    (!required || !!value.trim())
  );
}
function canonicalId(id: unknown) {
  return isValidEntityId(id) && id === id.toLowerCase();
}
function distinct(items: readonly { readonly id: string }[]) {
  if (!Array.isArray(items)) return false;
  const seen = new Set<string>();
  for (const item of items) {
    if (!item || !canonicalId(item.id) || seen.has(item.id)) return false;
    seen.add(item.id);
  }
  return true;
}
export function validateDetails(d: DraftDetails): Result<DraftDetails> {
  if (!d || typeof d !== 'object') return invalid('Missing draft details.');
  for (const field of suggestionFields) {
    const maxLength =
      field === 'title'
        ? MISSION_LIMITS.title
        : field === 'notes'
          ? MISSION_LIMITS.notes
          : MISSION_LIMITS.description;
    const result = validateText(d[field], { field, maxLength, trim: false });
    if (!result.ok) return result;
  }
  if (d.category !== null && !MISSION_CATEGORIES.includes(d.category))
    return invalid('Invalid mission category.');
  if (d.chapterId !== null && !canonicalId(d.chapterId))
    return invalid('Invalid chapter.');
  if (
    d.difficulty !== null &&
    !['easy', 'typical', 'dangerous'].includes(d.difficulty)
  )
    return invalid('Invalid job difficulty.');
  if (
    d.ebPerPerson !== null &&
    (!Number.isSafeInteger(d.ebPerPerson) || d.ebPerPerson < 0)
  )
    return invalid(
      'Payment must be a nonnegative whole number of eb per person.',
    );
  if (
    !distinct(d.objectives) ||
    !d.objectives.every(
      (o) =>
        text(o.title, OBJECTIVE_LIMITS.title, true) &&
        text(o.description, OBJECTIVE_LIMITS.description) &&
        typeof o.required === 'boolean',
    )
  )
    return invalid('Invalid or duplicate proposed objective.');
  if (
    !distinct(d.references) ||
    !d.references.every(
      (r) =>
        ['npc', 'faction', 'location'].includes(r.kind) &&
        text(r.name, SCENE_LIMITS.location, true) &&
        text(r.notes, MISSION_LIMITS.notes),
    )
  )
    return invalid('Invalid or duplicate mission reference.');
  return success(d);
}
export function validateMissionDraft(
  draft: MissionDraft,
): Result<MissionDraft> {
  if (!draft || draft.schemaVersion !== 1)
    return invalid('Invalid draft version.');
  const metadata = validateEntityMetadata(draft);
  if (!metadata.ok) return metadata;
  if (!canonicalId(draft.id)) return invalid('Invalid draft ID.');
  if (!MISSION_ORIGINS.includes(draft.origin))
    return invalid('Invalid mission origin.');
  if (draft.campaignId !== null && !canonicalId(draft.campaignId))
    return invalid('Invalid campaign.');
  const target = draft.target;
  if (
    target !== null &&
    (!target ||
      !draft.campaignId ||
      !canonicalId(target.missionId) ||
      !Number.isSafeInteger(target.baseRevision) ||
      target.baseRevision < 1)
  )
    return invalid('Invalid mission association.');
  const details = validateDetails(draft.details);
  if (!details.ok) return details;
  if (!draft.campaignId && draft.details.chapterId !== null)
    return invalid('A standalone draft cannot reference a chapter.');
  const suggestions = validateSuggestions(draft);
  if (!suggestions.ok) return suggestions;
  return success(draft);
}
export function validateSuggestions(
  draft: Pick<MissionDraft, 'campaignId' | 'suggestions'>,
): Result<void> {
  if (!distinct(draft.suggestions))
    return invalid('Invalid or duplicate suggestion ID.');
  for (const s of draft.suggestions) {
    if (
      !suggestionFields.includes(s.field) ||
      !text(s.original, MISSION_LIMITS.description, true) ||
      !text(s.text, MISSION_LIMITS.description, true) ||
      !['pending', 'used', 'rejected'].includes(s.decision)
    )
      return invalid('Invalid draft suggestion.');
    // A future explicit standalone copy retains its original source scope.
    if (
      !distinct(s.evidence) ||
      !s.evidence.length ||
      !s.evidence.every(
        (e) =>
          validEvidence(e) &&
          (e.campaignId === null || e.campaignId === draft.campaignId),
      )
    )
      return invalid('Invalid suggestion evidence or scope.');
  }
  return success(undefined);
}
