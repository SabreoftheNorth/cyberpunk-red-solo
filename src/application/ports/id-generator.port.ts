import type { EntityId } from '@domain/shared/entity-id';

export interface IdGeneratorPort {
  generate<Kind extends string>(kind: Kind): EntityId<Kind>;
}
