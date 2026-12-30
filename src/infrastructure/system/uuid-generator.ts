import type { IdGeneratorPort } from '@application/ports/id-generator.port';

import { parseEntityId } from '@domain/shared/entity-id';

import type { EntityId } from '@domain/shared/entity-id';

export class UuidGenerator implements IdGeneratorPort {
  generate<Kind extends string>(kind: Kind): EntityId<Kind> {
    const result = parseEntityId(globalThis.crypto.randomUUID(), kind);

    if (!result.ok) {
      throw new Error(result.error.message);
    }

    return result.value;
  }
}
