import type { CampaignId, EntityId, Timestamp } from '@domain/shared';
import type { DiceRoll } from '@domain/dice/index';
import type { DVCheckResult, OpposedCheckResult } from '@domain/checks/index';
import type { ClosedQuestionResult } from '@domain/oracle/index';
import type { ApplicationResult } from '@application/shared/application-result';
import type { Resolution } from '@application/tables/resolution';
import type { OpenQuestionResult } from '@application/oracle/open-question-service';
export type RollId = EntityId<'roll'>;
export type RollPayload =
  | { readonly kind: 'dice'; readonly result: DiceRoll }
  | { readonly kind: 'dv'; readonly result: DVCheckResult }
  | { readonly kind: 'opposed'; readonly result: OpposedCheckResult }
  | { readonly kind: 'closed'; readonly result: ClosedQuestionResult }
  | { readonly kind: 'table'; readonly result: Resolution }
  | { readonly kind: 'open'; readonly result: OpenQuestionResult };
export type RollRecord = RollPayload & {
  readonly id: RollId;
  readonly schemaVersion: 1 | 2;
  readonly disposition?: Disposition;
  readonly suggestion?: string;
  readonly interpretation?: string;
  readonly occurredAt: Timestamp;
  readonly campaignId: CampaignId | null;
};
// The nested Open Question text belongs to the immutable snapshot.
// An explicit empty edit must override even a nonempty original.
export function interpretationOf(record: RollRecord): string {
  return (
    record.interpretation ??
    (record.kind === 'open' ? record.result.interpretation : '')
  );
}
export type Disposition = 'Kept' | 'Passed';
export type ReviewChange =
  | {
      field: 'disposition';
      value: Disposition | null;
      expected: Disposition | null;
    }
  | { field: 'suggestion'; value: string; expected: string };
export interface RollHistoryRepository {
  review(
    id: RollId,
    campaignId: CampaignId | null,
    change: ReviewChange,
  ): Promise<ApplicationResult<void>>;
  interpret(
    id: RollId,
    campaignId: CampaignId | null,
    text: string,
    expectedText: string,
  ): Promise<ApplicationResult<void>>;
  append(record: RollRecord): Promise<ApplicationResult<void>>;
  list(
    campaignId: CampaignId | null,
  ): Promise<ApplicationResult<readonly RollRecord[]>>;
}
