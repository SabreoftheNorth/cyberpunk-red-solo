import { describe, expect, it } from 'vitest';
import {
  parseDiceExpression,
  resolveDice,
  resolveCriticalD10,
} from '@domain/dice/index';

describe('dice expressions', () => {
  it.each(['d6', '2d10+3', '1d100-5', '100d6', 'D10'])('accepts %s', (text) =>
    expect(parseDiceExpression(text).ok).toBe(true),
  );
  it.each([
    '0d6',
    '101d10',
    'd20',
    'd0',
    '2d6+1.5',
    'd10+9007199254740991',
    '',
  ])('rejects %s', (text) => expect(parseDiceExpression(text).ok).toBe(false));
  it('preserves ordinary dice without critical resolution', () => {
    expect(
      resolveDice({ count: 2, sides: 10, modifier: -3 }, [10, 1], 'manual'),
    ).toMatchObject({
      ok: true,
      value: { subtotal: 11, total: 8, values: [10, 1], origin: 'manual' },
    });
  });
  it.each([
    [[0]],
    [[11]],
    [[1.5]],
    [[]],
    [[1, 2]],
    [[NaN]],
    [Array<number>(1)],
  ])('rejects invalid values %j', (values) => {
    expect(
      resolveDice({ count: 1, sides: 10, modifier: 0 }, values, 'manual').ok,
    ).toBe(false);
  });
});
describe('critical d10', () => {
  for (let initial = 1; initial <= 10; initial++) {
    if (initial === 1 || initial === 10) {
      for (let extra = 1; extra <= 10; extra++) {
        it(`resolves ${initial} and ${extra}`, () =>
          expect(resolveCriticalD10(initial, extra, 'manual')).toMatchObject({
            ok: true,
            value: { total: initial === 1 ? 1 - extra : 10 + extra },
          }));
      }
    } else {
      it(`resolves ${initial} without extra die`, () =>
        expect(resolveCriticalD10(initial, null, 'manual')).toMatchObject({
          ok: true,
          value: { total: initial, critical: 'none' },
        }));
    }
  }
  it.each([
    [1, null],
    [10, null],
    [5, 1],
    [0, null],
    [10, 11],
    [1, 0],
  ])('rejects invalid critical pair %s %s', (initial, extra) =>
    expect(resolveCriticalD10(initial as number, extra, 'manual').ok).toBe(
      false,
    ),
  );
});
