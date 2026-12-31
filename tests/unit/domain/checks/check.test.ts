import { describe, expect, it } from 'vitest';
import {
  prepareCheck,
  resolveDVCheck,
  resolveOpposedCheck,
  resolveCheck,
  DIFFICULTY_VALUES,
} from '@domain/checks/index';
import type { CheckInput } from '@domain/checks/index';
import { resolveCriticalD10 } from '@domain/dice/index';
const base: CheckInput = {
  stat: 8,
  skill: 6,
  modifiers: [],
  complementary: false,
  extraTime: false,
  luckAvailable: 3,
  luckSpent: 0,
};
function dice(initial: number, additional: number | null = null) {
  const r = resolveCriticalD10(initial, additional, 'manual');
  if (!r.ok) throw new Error('Invalid fixture');
  return r.value;
}
describe('skill checks', () => {
  it('uses official DVs', () =>
    expect(Object.values(DIFFICULTY_VALUES)).toEqual([
      9, 13, 15, 17, 21, 24, 29,
    ]));
  it.each([17, 18, 19, 20, 21])('strict DV %s', (dv) =>
    expect(resolveDVCheck(base, dice(5), dv)).toMatchObject({
      ok: true,
      value: { succeeded: 19 > dv, margin: 19 - dv },
    }),
  );
  it('defender wins ties', () =>
    expect(resolveOpposedCheck(base, dice(5), base, dice(5))).toMatchObject({
      ok: true,
      value: { winner: 'defender', margin: 0 },
    }));
  it('attacker wins by one', () =>
    expect(resolveOpposedCheck(base, dice(6), base, dice(5))).toMatchObject({
      ok: true,
      value: { winner: 'attacker', margin: 1 },
    }));
  it('defender wins by one', () =>
    expect(resolveOpposedCheck(base, dice(4), base, dice(5))).toMatchObject({
      ok: true,
      value: { winner: 'defender', margin: -1 },
    }));
  it('combines modifiers, bonuses and luck', () =>
    expect(
      resolveCheck(
        {
          ...base,
          modifiers: [
            { label: 'Darkness', value: -4 },
            { label: 'Tool', value: 2 },
          ],
          complementary: true,
          extraTime: true,
          luckSpent: 2,
        },
        dice(5),
      ),
    ).toMatchObject({
      ok: true,
      value: { total: 21, modifierTotal: -2, bonusTotal: 2, luckRemaining: 1 },
    }));
  it('untrained skill', () =>
    expect(resolveCheck({ ...base, skill: 0 }, dice(5))).toMatchObject({
      ok: true,
      value: { total: 13 },
    }));
  it('critical success can fail', () =>
    expect(
      resolveDVCheck({ ...base, stat: 1, skill: 0 }, dice(10, 1), 29),
    ).toMatchObject({ ok: true, value: { succeeded: false } }));
  it('critical failure can succeed', () =>
    expect(resolveDVCheck(base, dice(1, 1), 9)).toMatchObject({
      ok: true,
      value: { succeeded: true },
    }));
  it.each([-1, 4, 1.5, NaN, Infinity])('rejects luck %s', (luckSpent) =>
    expect(prepareCheck({ ...base, luckSpent }).ok).toBe(false),
  );
  it.each([-1, 1.5, NaN, Infinity])('rejects stat %s', (stat) =>
    expect(prepareCheck({ ...base, stat }).ok).toBe(false),
  );
  it('rejects negative skill', () =>
    expect(prepareCheck({ ...base, skill: -1 }).ok).toBe(false));
  it('rejects invalid modifier', () =>
    expect(
      prepareCheck({ ...base, modifiers: [{ label: 'Bad', value: NaN }] }).ok,
    ).toBe(false));
  it('rejects blank modifier label', () =>
    expect(
      prepareCheck({ ...base, modifiers: [{ label: ' ', value: 1 }] }).ok,
    ).toBe(false));
  it('rejects invalid DV', () =>
    expect(resolveDVCheck(base, dice(5), NaN).ok).toBe(false));
  it('rejects forged dice total', () =>
    expect(resolveCheck(base, { ...dice(5), total: 100 }).ok).toBe(false));
  it('copies modifier inputs', () => {
    const modifiers = [{ label: 'Tool', value: 1 }];
    const result = prepareCheck({ ...base, modifiers });
    modifiers[0]!.value = 9;
    expect(result).toMatchObject({
      ok: true,
      value: { modifiers: [{ value: 1 }] },
    });
  });
});
