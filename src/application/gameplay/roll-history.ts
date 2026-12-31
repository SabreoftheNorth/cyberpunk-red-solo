import type { CampaignId, EntityId, Timestamp } from '@domain/shared';
import type { DiceRoll } from '@domain/dice/index';
import type { DVCheckResult, OpposedCheckResult } from '@domain/checks/index';
import type { ClosedQuestionResult } from '@domain/oracle/index';
import type { ApplicationResult } from '@application/shared/application-result';
import type { TableResult } from '@domain/tables/index';
import type { OpenQuestionResult } from '@application/oracle/open-question-service';
export type RollId = EntityId<'roll'>;
export type RollPayload =
  | { readonly kind: 'dice'; readonly result: DiceRoll }
  | { readonly kind: 'dv'; readonly result: DVCheckResult }
  | { readonly kind: 'opposed'; readonly result: OpposedCheckResult }
  | { readonly kind: 'closed'; readonly result: ClosedQuestionResult }
  | { readonly kind: 'table'; readonly result: TableResult }
  | { readonly kind: 'open'; readonly result: OpenQuestionResult };
export type RollRecord = RollPayload & {
  readonly id: RollId;
  readonly schemaVersion: 1;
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
export interface RollHistoryRepository {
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
