import {
  createDomainError,
  createEntityMetadata,
  failure,
  reviseEntityMetadata,
  success,
} from '@domain/shared';
import type { CampaignId, Timestamp, Result } from '@domain/shared';
import { snapshot } from '../snapshot';
import type { SceneId } from '../scenes';
import type {
  BeatChartId,
  BeatId,
  AlternativeId,
  BeatChart,
  Beat,
  BeatSource,
  BeatAlternative,
  Placement,
  ChartOwner,
  AuthoredBeat,
  TableBeat,
} from './beat-chart.types';
import { canAppend, pendingHookFollowUp } from './guidance';
import { invalid, validateBeatChart, validSource } from './validation';

function checked(chart: BeatChart): Result<BeatChart> {
  const valid = validateBeatChart(chart);
  return valid.ok ? success(snapshot(chart)) : valid;
}
export function createBeatChart(
  id: BeatChartId,
  campaignId: CampaignId | null,
  owner: ChartOwner,
  at: Timestamp,
): Result<BeatChart> {
  const meta = createEntityMetadata(id, at);
  if (!meta.ok) return meta;
  return checked({
    ...meta.value,
    schemaVersion: 1,
    campaignId,
    owner,
    currentId: null,
    beats: [],
  });
}

type BeatEdit =
  | {
      readonly type: 'offer';
      readonly id: AlternativeId;
      readonly source: BeatSource;
    }
  | {
      readonly type: 'follow-hook';
      readonly id: AlternativeId;
      readonly source: AuthoredBeat | TableBeat;
    }
  | {
      readonly type: 'select';
      readonly id: AlternativeId;
      readonly expected: AlternativeId | null;
    }
  | {
      readonly type: 'edit';
      readonly id: AlternativeId;
      readonly expected: string;
      readonly text: string;
    }
  | { readonly type: 'notes'; readonly notes: string }
  | { readonly type: 'scenes'; readonly sceneIds: readonly SceneId[] }
  | { readonly type: 'complete'; readonly outcome?: string }
  | { readonly type: 'skip' | 'reopen' };

export type ChartAction =
  | {
      readonly type: 'append';
      readonly id: BeatId;
      readonly placement: Placement;
    }
  | { readonly type: 'move'; readonly id: BeatId; readonly index: number }
  | { readonly type: 'current'; readonly id: BeatId | null }
  | { readonly type: 'beat'; readonly id: BeatId; readonly edit: BeatEdit };

const conflict = (message: string) =>
  failure(createDomainError('CONFLICT', message));
function sourceText(source: BeatSource) {
  return source.kind === 'table'
    ? source.lookup.record.result.entry.text
    : source.text;
}
// Historical standalone copies may retain evidence. All new choices
// must originate in the exact current scope.
function matchesScope(source: BeatSource, campaign: CampaignId | null) {
  if (source.kind === 'table')
    return source.lookup.record.campaignId === campaign;
  return (
    source.kind === 'authored' ||
    source.evidence.every((e) => e.campaignId === campaign)
  );
}
function changeBeat(
  b: Beat,
  edit: BeatEdit,
  campaign: CampaignId | null,
): Result<Beat> {
  const find = (id: AlternativeId) => b.alternatives.find((a) => a.id === id);
  function replace(next: BeatAlternative): Beat {
    return {
      ...b,
      alternatives: b.alternatives.map((a) => (a.id === next.id ? next : a)),
    };
  }
  if (edit.type === 'notes') return success({ ...b, notes: edit.notes });
  if (edit.type === 'scenes') return success({ ...b, sceneIds: edit.sceneIds });
  if (edit.type === 'reopen')
    return b.status === 'pending'
      ? invalid('Beat already pending.')
      : success({ ...b, status: 'pending' });
  if (b.status !== 'pending')
    return conflict(
      'Reopen this Beat before changing its content or progress.',
    );
  switch (edit.type) {
    case 'skip':
      return success({ ...b, status: 'skipped' });
    case 'complete': {
      const alt = b.selectedId && find(b.selectedId);
      if (!alt) return invalid('Select an alternative before completion.');
      const completed =
        edit.outcome === undefined
          ? b
          : replace({ ...alt, outcome: edit.outcome });
      return success({ ...completed, status: 'completed' });
    }
    case 'offer': {
      const { source, id } = edit;
      if (
        !validSource(source, b.placement.type, campaign) ||
        !matchesScope(source, campaign)
      )
        return invalid('Invalid Beat source or scope.');
      const alt: BeatAlternative = {
        schemaVersion: 1,
        id,
        source,
        followUp: null,
        text: sourceText(source),
        outcome: '',
      };
      return success({ ...b, alternatives: [...b.alternatives, alt] });
    }
    case 'follow-hook': {
      const alt = find(edit.id);
      const target = alt && pendingHookFollowUp(alt);
      const source = edit.source;
      if (
        !alt ||
        !target ||
        !validSource(source, target, campaign) ||
        !matchesScope(source, campaign)
      )
        return invalid('Unexpected Hook follow-up.');
      return success(
        replace({ ...alt, followUp: source, text: sourceText(source) }),
      );
    }
    case 'select': {
      if (b.selectedId !== edit.expected)
        return conflict('The selected alternative has changed.');
      const alt = find(edit.id);
      if (!alt || pendingHookFollowUp(alt))
        return invalid('Choose a resolved alternative from this Beat.');
      return success({ ...b, selectedId: edit.id });
    }
    case 'edit': {
      const alt = find(edit.id);
      if (!alt || pendingHookFollowUp(alt))
        return invalid('Resolve the alternative before editing.');
      if (alt.text !== edit.expected)
        return conflict('The alternative text has changed.');
      return success(replace({ ...alt, text: edit.text }));
    }
    default:
      return invalid('Unknown Beat edit.');
  }
}

// Every operation changes only this aggregate. The player controls the cursor.
export function reviseBeatChart(
  chart: BeatChart,
  action: ChartAction,
  at: Timestamp,
): Result<BeatChart> {
  const valid = validateBeatChart(chart);
  if (!valid.ok) return valid;
  const meta = reviseEntityMetadata(chart, at);
  if (!meta.ok) return meta;
  const beats = [...chart.beats];
  let currentId = chart.currentId;
  switch (action.type) {
    case 'append':
      if (!action.placement || !canAppend(chart, action.placement))
        return invalid(
          'Outside solo guidance. Use an authored placement to override.',
        );
      beats.push({
        schemaVersion: 1,
        id: action.id,
        placement: action.placement,
        status: 'pending',
        notes: '',
        sceneIds: [],
        selectedId: null,
        alternatives: [],
      });
      break;
    case 'current':
      currentId = action.id;
      break;
    case 'move':
    case 'beat': {
      const index = beats.findIndex((b) => b.id === action.id);
      const beat = beats[index];
      if (!beat) return invalid('Unknown Beat position.');
      if (action.type === 'move') {
        if (
          !Number.isSafeInteger(action.index) ||
          action.index < 0 ||
          action.index >= beats.length
        )
          return invalid('Invalid Beat position.');
        beats.splice(index, 1);
        beats.splice(action.index, 0, beat);
      } else {
        const changed = changeBeat(beat, action.edit, chart.campaignId);
        if (!changed.ok) return changed;
        beats[index] = changed.value;
      }
      break;
    }
    default:
      return invalid('Unknown chart operation.');
  }
  return checked({ ...chart, ...meta.value, currentId, beats });
}
