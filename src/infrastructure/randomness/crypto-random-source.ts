import type { RandomSourcePort } from '@application/ports/random-source.port';

const UINT32_RANGE = 2 ** 32;

export class CryptoRandomSource implements RandomSourcePort {
  nextInteger(min: number, max: number): number {
    if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max) {
      throw new RangeError('Invalid random integer range.');
    }

    const range = max - min + 1;

    if (!Number.isSafeInteger(range) || range > UINT32_RANGE) {
      throw new RangeError('Random integer range exceeds the supported limit.');
    }

    if (range === 1) {
      return min;
    }

    const limit = UINT32_RANGE - (UINT32_RANGE % range);

    const buffer = new Uint32Array(1);

    while (true) {
      globalThis.crypto.getRandomValues(buffer);

      const value = buffer[0];

      if (value === undefined) {
        throw new Error('Random value generation failed.');
      }

      if (value < limit) {
        return min + (value % range);
      }
    }
  }
}
