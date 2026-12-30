import { CAMPAIGN_EVENT_SCHEMA_VERSION } from './campaign-event';

import type { CampaignEvent } from './campaign-event';

import { isJsonObject } from './event-data';

import type { JsonObject } from './event-data';

import { createApplicationError } from '@application/shared/application-error';

import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import type { CampaignExecutionContext } from '@application/shared/execution-context';

import type { ClockPort } from '@application/ports/clock.port';

import type { IdGeneratorPort } from '@application/ports/id-generator.port';

export interface CampaignEventFactoryDependencies {
  readonly clock: ClockPort;
  readonly ids: IdGeneratorPort;
}

const EVENT_TYPE_PATTERN = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/;

export class CampaignEventFactory {
  constructor(
    private readonly dependencies: CampaignEventFactoryDependencies,
  ) {}

  create<const Type extends string, Payload extends JsonObject>(
    type: Type,
    payload: Payload,
    context: CampaignExecutionContext,
  ): ApplicationResult<CampaignEvent<Type, Payload>> {
    if (!EVENT_TYPE_PATTERN.test(type)) {
      return applicationFailure(
        createApplicationError(
          'VALIDATION_ERROR',
          'Invalid campaign event type.',
          { type },
        ),
      );
    }

    if (!isJsonObject(payload)) {
      return applicationFailure(
        createApplicationError(
          'VALIDATION_ERROR',
          'Campaign event payload must be JSON-compatible.',
        ),
      );
    }

    return applicationSuccess({
      id: this.dependencies.ids.generate('campaign-event'),

      schemaVersion: CAMPAIGN_EVENT_SCHEMA_VERSION,

      type,
      campaignId: context.campaignId,
      operationId: context.operationId,
      occurredAt: this.dependencies.clock.now(),
      payload,
    });
  }
}
