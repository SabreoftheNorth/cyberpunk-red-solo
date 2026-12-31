import { describe, expect, it } from 'vitest';
import { DiceService } from '@application/dice/dice-service';
import { CheckService } from '@application/checks/check-service';
import type { CheckInput } from '@domain/checks/index';
const base: CheckInput = {
  stat: 8,
  skill: 6,
  modifiers: [],
  complementary: false,
  extraTime: false,
  luckAvailable: 3,
  luckSpent: 0,
};
const automatic = { mode: 'automatic' } as const;
const manual = { mode: 'manual', initial: 5, additional: null } as const;
function fixture(values: number[]) {
  let calls = 0;
  const service = new CheckService(
    new DiceService({
      nextInteger: () => {
        const v = values[calls++];
        if (v === undefined) throw new Error('Exhausted');
        return v;
      },
    }),
  );
  return { service, calls: () => calls };
}
describe('check service', () => {
  it('automatic critical', () => {
    const f = fixture([10, 10]);
    expect(f.service.dv(base, 29, automatic)).toMatchObject({
      ok: true,
      value: { check: { total: 34 }, succeeded: true },
    });
    expect(f.calls()).toBe(2);
  });
  it('manual consumes no randomness', () => {
    const f = fixture([]);
    expect(f.service.dv(base, 17, manual)).toMatchObject({
      ok: true,
      value: { succeeded: true },
    });
    expect(f.calls()).toBe(0);
  });
  it('invalid luck before rolling', () => {
    const f = fixture([5]);
    expect(f.service.dv({ ...base, luckSpent: 4 }, 17, automatic).ok).toBe(
      false,
    );
    expect(f.calls()).toBe(0);
  });
  it('invalid DV before rolling', () => {
    const f = fixture([5]);
    expect(f.service.dv(base, NaN, automatic).ok).toBe(false);
    expect(f.calls()).toBe(0);
  });
  it('invalid defender before rolling', () => {
    const f = fixture([5]);
    expect(
      f.service.opposed(base, automatic, { ...base, luckSpent: 4 }, automatic)
        .ok,
    ).toBe(false);
    expect(f.calls()).toBe(0);
  });
  it('invalid manual defender before rolling', () => {
    const f = fixture([5]);
    expect(
      f.service.opposed(base, automatic, base, {
        mode: 'manual',
        initial: 10,
        additional: null,
      }).ok,
    ).toBe(false);
    expect(f.calls()).toBe(0);
  });
  it('independent opposed rolls', () => {
    const f = fixture([10, 2, 5]);
    expect(f.service.opposed(base, automatic, base, automatic)).toMatchObject({
      ok: true,
      value: { winner: 'attacker', margin: 7 },
    });
    expect(f.calls()).toBe(3);
  });
  it('mixed opposed modes', () => {
    const f = fixture([5]);
    expect(f.service.opposed(base, automatic, base, manual)).toMatchObject({
      ok: true,
      value: { winner: 'defender' },
    });
    expect(f.calls()).toBe(1);
  });
  it('random failure propagated', () =>
    expect(fixture([]).service.dv(base, 17, automatic)).toMatchObject({
      ok: false,
      error: { code: 'DEPENDENCY_ERROR' },
    }));
});
