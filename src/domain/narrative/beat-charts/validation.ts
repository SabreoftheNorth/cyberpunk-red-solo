import {
  createDomainError,
  failure,
  isValidEntityId,
  success,
  validateEntityMetadata,
} from '@domain/shared';
import type { Result, CampaignId } from '@domain/shared';
import { validEvidence } from '../mission-builder/evidence';
import { MISSION_LIMITS } from '../missions';
import { SCENE_LIMITS } from '../scenes';
import { BEAT_TYPES } from './beat-chart.types';
import type {
  Beat,
  BeatAlternative,
  BeatChart,
  BeatLookup,
  BeatType,
  BeatSource,
} from './beat-chart.types';
import {
  firstMiddleBeat,
  beatExpression,
  pendingHookFollowUp,
} from './guidance';

export const invalid = (message: string) =>
  failure(createDomainError('VALIDATION_ERROR', message));
function id(value: unknown) {
  return isValidEntityId(value) && value === value.toLowerCase();
}
function text(value: unknown, limit: number, required = false) {
  return (
    typeof value === 'string' &&
    value.length <= limit &&
    (!required || !!value.trim())
  );
}

function validLookup(
  lookup: BeatLookup,
  type: BeatType,
  campaign: CampaignId | null,
) {
  if (
    !lookup ||
    lookup.role !== type ||
    lookup.record?.kind !== 'table' ||
    !validEvidence(lookup.record)
  )
    return false;
  const { record } = lookup;
  if (record.campaignId !== campaign && record.campaignId !== null)
    return false;
  const { table, entry, steps, pack } = record.result;
  const { count, sides, modifier } = table.expression;
  // These five role tables are flat. A Hook redirect has its own record.
  return (
    !!pack &&
    record.schemaVersion === 2 &&
    !steps &&
    !entry.link &&
    count === 1 &&
    modifier === 0 &&
    sides === beatExpression(type).sides &&
    (type !== 'hook' || entry.min === entry.max)
  );
}

export function validSource(
  source: BeatSource,
  type: BeatType,
  campaign: CampaignId | null,
): boolean {
  switch (source?.kind) {
    case 'authored':
      return text(source.text, SCENE_LIMITS.description, true);
    case 'table':
      return validLookup(source.lookup, type, campaign);
    case 'inspired': {
      if (
        !text(source.text, SCENE_LIMITS.description, true) ||
        !Array.isArray(source.evidence) ||
        !source.evidence.length
      )
        return false;
      const seen = new Set<string>();
      for (const e of source.evidence) {
        if (
          !validEvidence(e) ||
          seen.has(e.id) ||
          (e.campaignId !== campaign && e.campaignId !== null)
        )
          return false;
        seen.add(e.id);
      }
      return true;
    }
    default:
      return false;
  }
}

function validAlternative(
  a: BeatAlternative,
  type: BeatType,
  campaign: CampaignId | null,
) {
  if (
    !a ||
    a.schemaVersion !== 1 ||
    !id(a.id) ||
    !text(a.text, SCENE_LIMITS.description, true) ||
    !text(a.outcome, SCENE_LIMITS.outcome) ||
    !validSource(a.source, type, campaign)
  )
    return false;
  const follow = a.followUp;
  if (follow === null) return true;
  const target = pendingHookFollowUp({ ...a, followUp: null });
  if (
    !target ||
    a.source.kind !== 'table' ||
    !follow ||
    !['table', 'authored'].includes(follow.kind) ||
    !validSource(follow, target, campaign)
  )
    return false;
  if (follow.kind === 'authored') return true;
  const first = a.source.lookup.record;
  const next = follow.lookup.record;
  return first.id !== next.id;
}
function validPlacement(beat: Beat) {
  const p = beat.placement;
  if (!p || !BEAT_TYPES.includes(p.type)) return false;
  if (p.mode === 'authored') return !('first' in p);
  if (p.mode !== 'guided') return false;
  if (p.first === undefined) return true;
  const result = firstMiddleBeat(p.first);
  return result.ok && result.value === p.type;
}

export function validateBeatChart(chart: BeatChart): Result<BeatChart> {
  if (!chart || chart.schemaVersion !== 1 || !id(chart.id))
    return invalid('Invalid Beat Chart identity or version.');
  const metadata = validateEntityMetadata(chart);
  if (!metadata.ok) return metadata;
  const { campaignId, owner } = chart;
  if (
    (campaignId !== null && !id(campaignId)) ||
    !owner ||
    !id(owner.id) ||
    !['draft', 'mission'].includes(owner.kind) ||
    (owner.kind === 'mission' && campaignId === null)
  )
    return invalid('Invalid chart owner or campaign.');
  if (!Array.isArray(chart.beats)) return invalid('Missing Beat positions.');
  const positions = new Set<string>();
  const alternatives = new Set<string>();
  for (const beat of chart.beats) {
    if (
      !beat ||
      beat.schemaVersion !== 1 ||
      !id(beat.id) ||
      positions.has(beat.id) ||
      !validPlacement(beat) ||
      !['pending', 'completed', 'skipped'].includes(beat.status) ||
      !text(beat.notes, MISSION_LIMITS.notes)
    )
      return invalid('Invalid or duplicate Beat position.');
    positions.add(beat.id);
    if (
      !Array.isArray(beat.sceneIds) ||
      (!campaignId && beat.sceneIds.length) ||
      new Set(beat.sceneIds).size !== beat.sceneIds.length ||
      !Array.from(beat.sceneIds).every(id)
    )
      return invalid('Invalid scene links.');
    if (!Array.isArray(beat.alternatives))
      return invalid('Missing Beat alternatives.');
    let selected = false;
    for (const alt of beat.alternatives) {
      if (
        !validAlternative(alt, beat.placement.type, campaignId) ||
        alternatives.has(alt.id)
      )
        return invalid('Invalid or duplicate Beat alternative.');
      alternatives.add(alt.id);
      if (alt.id === beat.selectedId) {
        if (pendingHookFollowUp(alt))
          return invalid('Resolve the Hook follow-up before selecting it.');
        selected = true;
      }
    }
    if (!selected && (beat.selectedId !== null || beat.status === 'completed'))
      return invalid('Missing selected alternative.');
  }
  if (chart.currentId !== null && !positions.has(chart.currentId))
    return invalid('Unknown current Beat.');
  return success(chart);
}
