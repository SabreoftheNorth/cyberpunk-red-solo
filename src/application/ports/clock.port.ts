import type { Timestamp } from '@domain/shared/timestamp';

export interface ClockPort {
  now(): Timestamp;
}
