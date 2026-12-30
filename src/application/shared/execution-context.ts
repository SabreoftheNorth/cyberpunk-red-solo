import type { CampaignId, EntityId } from '@domain/shared/entity-id';

import type { Timestamp } from '@domain/shared/timestamp';

export type OperationId = EntityId<'operation'>;

export interface ExecutionContext {
  readonly operationId: OperationId;
  readonly requestedAt: Timestamp;
}

export interface CampaignExecutionContext extends ExecutionContext {
  readonly campaignId: CampaignId;
}

export function createExecutionContext(
  operationId: OperationId,
  requestedAt: Timestamp,
): ExecutionContext {
  return {
    operationId,
    requestedAt,
  };
}

export function withCampaignContext(
  context: ExecutionContext,
  campaignId: CampaignId,
): CampaignExecutionContext {
  return {
    ...context,
    campaignId,
  };
}
