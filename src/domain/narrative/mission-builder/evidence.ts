import { isValidEntityId, isValidTimestamp } from '@domain/shared';
import { resolveClosedQuestion } from '@domain/oracle/index';
import {
  canonical,
  validOpenSnapshot,
  validTableSnapshot,
} from '@domain/tables/snapshots';
import type { GenerationEvidence } from './mission-draft.types';

export function validEvidence(e: GenerationEvidence): boolean {
  if (
    !e ||
    !isValidEntityId(e.id) ||
    !isValidTimestamp(e.occurredAt) ||
    (e.campaignId !== null && !isValidEntityId(e.campaignId)) ||
    ![1, 2].includes(e.schemaVersion) ||
    (e.disposition !== undefined &&
      e.disposition !== 'Kept' &&
      e.disposition !== 'Passed') ||
    [e.suggestion, e.interpretation].some(
      (t) => t !== undefined && (typeof t !== 'string' || t.length > 10000),
    )
  )
    return false;
  try {
    switch (e.kind) {
      case 'table':
        return validTableSnapshot(e.result, e.schemaVersion);
      case 'open':
        return validOpenSnapshot(e.result, e.schemaVersion);
      case 'closed': {
        const roll = resolveClosedQuestion(
          e.result,
          e.result.roll,
          e.result.origin,
        );
        return roll.ok && canonical(roll.value) === canonical(e.result);
      }
      default:
        return false;
    }
  } catch {
    return false;
  }
}
