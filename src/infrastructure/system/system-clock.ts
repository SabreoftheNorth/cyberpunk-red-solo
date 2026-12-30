import type { ClockPort } from '@application/ports/clock.port';

import { timestampFromEpoch } from '@domain/shared/timestamp';

import type { Timestamp } from '@domain/shared/timestamp';

export class SystemClock implements ClockPort {
  now(): Timestamp {
    const result = timestampFromEpoch(Date.now());

    if (!result.ok) {
      throw new Error(result.error.message);
    }

    return result.value;
  }
}
