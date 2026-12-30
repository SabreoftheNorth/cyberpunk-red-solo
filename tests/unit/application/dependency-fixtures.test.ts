import { describe, expect, it } from 'vitest';

import { isValidEntityId } from '@domain/shared/entity-id';

import {
  FixedClock,
  SequentialIdGenerator,
  SequenceRandomSource,
} from '../../fixtures/application-dependencies';

describe('Fixed clock', () => {
  it('returns a deterministic timestamp', () => {
    const clock = new FixedClock();

    expect(clock.now()).toBe('2026-01-01T00:00:00.000Z');
  });

  it('supports explicit time changes', () => {
    const clock = new FixedClock();

    clock.set('2026-01-02T00:00:00.000Z');

    expect(clock.now()).toBe('2026-01-02T00:00:00.000Z');
  });

  it('rejects invalid timestamps', () => {
    expect(() => new FixedClock('invalid')).toThrow();
  });

  it('preserves time after an invalid update', () => {
    const clock = new FixedClock();

    expect(() => clock.set('invalid')).toThrow();

    expect(clock.now()).toBe('2026-01-01T00:00:00.000Z');
  });
});

describe('Sequential identifier generator', () => {
  it('generates valid UUIDs', () => {
    const ids = new SequentialIdGenerator();

    expect(isValidEntityId(ids.generate('campaign'))).toBe(true);
  });

  it('generates distinct identifiers', () => {
    const ids = new SequentialIdGenerator();

    expect(ids.generate('mission')).not.toBe(ids.generate('mission'));
  });

  it('generates reproducible sequences', () => {
    const first = new SequentialIdGenerator();
    const second = new SequentialIdGenerator();

    expect(first.generate('campaign')).toBe(second.generate('campaign'));
  });
});

describe('Sequence random source', () => {
  it('returns supplied values in order', () => {
    const source = new SequenceRandomSource([1, 6, 3]);

    expect(source.nextInteger(1, 6)).toBe(1);
    expect(source.nextInteger(1, 6)).toBe(6);
    expect(source.nextInteger(1, 6)).toBe(3);
  });

  it('supports different integer ranges', () => {
    const source = new SequenceRandomSource([6, 10, 100]);

    expect(source.nextInteger(1, 6)).toBe(6);
    expect(source.nextInteger(1, 10)).toBe(10);
    expect(source.nextInteger(1, 100)).toBe(100);
  });

  it('rejects exhausted sequences', () => {
    const source = new SequenceRandomSource([]);

    expect(() => source.nextInteger(1, 6)).toThrow('exhausted');
  });

  it('rejects out-of-range values', () => {
    const source = new SequenceRandomSource([7]);

    expect(() => source.nextInteger(1, 6)).toThrow('outside');
  });

  it('rejects fractional values', () => {
    const source = new SequenceRandomSource([1.5]);

    expect(() => source.nextInteger(1, 6)).toThrow();
  });

  it.each([
    [6, 1],
    [1.5, 6],
    [1, 6.5],
    [Number.NaN, 6],
    [1, Number.POSITIVE_INFINITY],
  ])('rejects invalid range %s to %s', (min, max) => {
    const source = new SequenceRandomSource([3]);

    expect(() => source.nextInteger(min, max)).toThrow(
      'Invalid random integer range',
    );
  });

  it('does not consume values on invalid requests', () => {
    const source = new SequenceRandomSource([10]);

    expect(() => source.nextInteger(1, 6)).toThrow();

    expect(source.nextInteger(1, 10)).toBe(10);
  });

  it('copies the supplied sequence', () => {
    const values = [3];

    const source = new SequenceRandomSource(values);

    values[0] = 6;

    expect(source.nextInteger(1, 6)).toBe(3);
  });
});
