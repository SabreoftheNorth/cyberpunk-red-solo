import { describe, expect, it, vi } from 'vitest';

describe('Development tooling foundation', () => {
  it('executes TypeScript tests', () => {
    const values: readonly number[] = [1, 2, 3];

    const total = values.reduce((sum, value) => sum + value, 0);

    expect(total).toBe(6);
  });

  it('supports structural equality assertions', () => {
    const result = {
      success: true,
      value: 10,
    };

    expect(result).toEqual({
      success: true,
      value: 10,
    });
  });

  it('supports deterministic mocked functions', () => {
    const randomSource = vi
      .fn<() => number>()
      .mockReturnValueOnce(4)
      .mockReturnValueOnce(7);

    expect(randomSource()).toBe(4);
    expect(randomSource()).toBe(7);

    expect(randomSource).toHaveBeenCalledTimes(2);
  });

  it('supports exception assertions', () => {
    const operation = (): never => {
      throw new Error('Foundation test error');
    };

    expect(operation).toThrow('Foundation test error');
  });

  it('supports asynchronous operations', async () => {
    const operation = Promise.resolve({
      success: true,
    });

    await expect(operation).resolves.toEqual({
      success: true,
    });
  });
});
