import {
  createExecutionContext,
  withCampaignContext,
} from './execution-context';

import type {
  ExecutionContext,
  CampaignExecutionContext,
} from './execution-context';

import type { ClockPort } from '@application/ports/clock.port';

import type { IdGeneratorPort } from '@application/ports/id-generator.port';

import type { CampaignId } from '@domain/shared/entity-id';

export interface ExecutionContextDependencies {
  readonly clock: ClockPort;
  readonly ids: IdGeneratorPort;
}

export class ExecutionContextFactory {
  constructor(private readonly dependencies: ExecutionContextDependencies) {}

  create(): ExecutionContext {
    return createExecutionContext(
      this.dependencies.ids.generate('operation'),
      this.dependencies.clock.now(),
    );
  }

  createForCampaign(campaignId: CampaignId): CampaignExecutionContext {
    return withCampaignContext(this.create(), campaignId);
  }
}
