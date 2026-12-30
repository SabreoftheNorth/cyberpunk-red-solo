import { describe, expect, it, vi } from 'vitest';

import {
  success,
  failure,
  isSuccess,
  isFailure,
  mapResult,
  flatMapResult,
  mapError,
  unwrapOr,
  collectResults,
} from '@domain/shared/result';

describe('Result', () => {
  it('creates successful results', () => {
    expect(success(10)).toEqual({
      ok: true,
      value: 10,
    });
  });

  it('creates failed results', () => {
    expect(failure('error')).toEqual({
      ok: false,
      error: 'error',
    });
  });

  it('identifies successful results', () => {
    expect(isSuccess(success(10))).toBe(true);
    expect(isSuccess(failure('error'))).toBe(false);
  });

  it('identifies failed results', () => {
    expect(isFailure(failure('error'))).toBe(true);
    expect(isFailure(success(10))).toBe(false);
  });

  it('maps successful values', () => {
    expect(mapResult(success(5), (value) => value * 2)).toEqual(success(10));
  });

  it('preserves failures when mapping', () => {
    const transform = vi.fn((value: number) => value * 2);

    const result = mapResult<number, number, string>(
      failure('error'),
      transform,
    );

    expect(result).toEqual(failure('error'));
    expect(transform).not.toHaveBeenCalled();
  });

  it('chains successful operations', () => {
    expect(flatMapResult(success(5), (value) => success(value + 5))).toEqual(
      success(10),
    );
  });

  it('propagates a chained failure', () => {
    expect(flatMapResult(success(5), () => failure('invalid'))).toEqual(
      failure('invalid'),
    );
  });

  it('does not chain an existing failure', () => {
    const transform = vi.fn((value: number) => success(value));

    const result = flatMapResult<number, number, string, never>(
      failure('error'),
      transform,
    );

    expect(result).toEqual(failure('error'));
    expect(transform).not.toHaveBeenCalled();
  });

  it('transforms error values', () => {
    expect(mapError(failure('error'), (error) => error.toUpperCase())).toEqual(
      failure('ERROR'),
    );
  });

  it('preserves successful values when mapping errors', () => {
    expect(
      mapError<number, string, string>(success(10), (error) =>
        error.toUpperCase(),
      ),
    ).toEqual(success(10));
  });

  it('unwraps successful values', () => {
    expect(unwrapOr(success(10), 0)).toBe(10);
  });

  it('returns a fallback for failures', () => {
    expect(unwrapOr(failure('error'), 0)).toBe(0);
  });

  it('collects successful results in order', () => {
    expect(collectResults([success(1), success(2), success(3)])).toEqual(
      success([1, 2, 3]),
    );
  });

  it('collects an empty result list', () => {
    expect(collectResults([])).toEqual(success([]));
  });

  it('returns the first failure during collection', () => {
    expect(
      collectResults([success(1), failure('first'), failure('second')]),
    ).toEqual(failure('first'));
  });
});
