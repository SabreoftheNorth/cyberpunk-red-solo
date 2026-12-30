import { createDomainError } from './domain-error';

import { failure, success } from './result';

import type { Result } from './result';

declare const entityIdBrand: unique symbol;

export type EntityId<Kind extends string = string> = string & {
  readonly [entityIdBrand]: Kind;
};

export type CampaignId = EntityId<'campaign'>;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const UUID_VERSION_PATTERN = /^[1-8]$/;

const UUID_VARIANT_PATTERN = /^[89ab]$/i;

export function isValidEntityId(value: unknown): value is string {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    return false;
  }

  return (
    UUID_VERSION_PATTERN.test(value.charAt(14)) &&
    UUID_VARIANT_PATTERN.test(value.charAt(19))
  );
}

export function parseEntityId<Kind extends string>(
  value: unknown,
  kind: Kind,
): Result<EntityId<Kind>> {
  if (!isValidEntityId(value)) {
    return failure(
      createDomainError('INVALID_IDENTIFIER', `Invalid ${kind} identifier.`, {
        kind,
      }),
    );
  }

  return success(value.toLowerCase() as EntityId<Kind>);
}

export function parseCampaignId(value: unknown): Result<CampaignId> {
  return parseEntityId(value, 'campaign');
}

export function entityIdsEqual<Kind extends string>(
  first: EntityId<Kind>,
  second: EntityId<NoInfer<Kind>>,
): boolean {
  return first === second;
}
