import { parseEntityId } from '@domain/shared/entity-id';

import { parseTimestamp } from '@domain/shared/timestamp';

import type { EntityId } from '@domain/shared/entity-id';

import type { Timestamp } from '@domain/shared/timestamp';

import type {
  ClockPort,
  IdGeneratorPort,
  RandomSourcePort,
} from '@application/ports/index';

export class FixedClock implements ClockPort {
  private timestamp: Timestamp;

  constructor(initial = '2026-01-01T00:00:00.000Z') {
    this.timestamp = this.parse(initial);
  }

  private parse(value: string): Timestamp {
    const result = parseTimestamp(value);

    if (!result.ok) {
      throw new Error('Invalid fixed clock timestamp.');
    }

    return result.value;
  }

  now(): Timestamp {
    return this.timestamp;
  }

  set(value: string): void {
    this.timestamp = this.parse(value);
  }
}

export class SequentialIdGenerator implements IdGeneratorPort {
  private sequence = 0;

  generate<Kind extends string>(kind: Kind): EntityId<Kind> {
    this.sequence += 1;

    const suffix = this.sequence.toString(16).padStart(12, '0');

    const result = parseEntityId(`00000000-0000-4000-8000-${suffix}`, kind);

    if (!result.ok) {
      throw new Error('Invalid generated fixture identifier.');
    }

    return result.value;
  }
}

export class SequenceRandomSource implements RandomSourcePort {
  private index = 0;

  private readonly values: readonly number[];

  constructor(values: readonly number[]) {
    this.values = [...values];
  }

  nextInteger(min: number, max: number): number {
    if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max) {
      throw new Error('Invalid random integer range.');
    }

    const value = this.values[this.index];

    if (value === undefined) {
      throw new Error('Random fixture sequence exhausted.');
    }

    if (!Number.isSafeInteger(value) || value < min || value > max) {
      throw new Error('Random fixture value is outside the requested range.');
    }

    this.index += 1;

    return value;
  }
}
