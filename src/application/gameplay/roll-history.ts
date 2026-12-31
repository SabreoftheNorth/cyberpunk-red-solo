import type { CampaignId, EntityId, Timestamp } from '@domain/shared';
import type { DiceRoll } from '@domain/dice/index';
import type { DVCheckResult, OpposedCheckResult } from '@domain/checks/index';
import type { ClosedQuestionResult } from '@domain/oracle/index';
import type { ApplicationResult } from '@application/shared/application-result';
export type RollId = EntityId<'roll'>;
export type RollPayload =
  | { readonly kind: 'dice'; readonly result: DiceRoll }
  | { readonly kind: 'dv'; readonly result: DVCheckResult }
  | { readonly kind: 'opposed'; readonly result: OpposedCheckResult }
  | { readonly kind: 'closed'; readonly result: ClosedQuestionResult };
export type RollRecord = RollPayload & {
  readonly id: RollId;
  readonly schemaVersion: 1;
  readonly interpretation?: string;
  readonly occurredAt: Timestamp;
  readonly campaignId: CampaignId | null;
};
export interface RollHistoryRepository {
  interpret(
    id: RollId,
    campaignId: CampaignId | null,
    text: string,
  ): Promise<ApplicationResult<void>>;
  append(record: RollRecord): Promise<ApplicationResult<void>>;
  list(
    campaignId: CampaignId | null,
  ): Promise<ApplicationResult<readonly RollRecord[]>>;
}
