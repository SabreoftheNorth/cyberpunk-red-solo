import { describe, expect, it } from 'vitest';
import { DiceService } from '@application/dice/dice-service';
import { SequenceRandomSource } from '../../fixtures/application-dependencies';
describe('dice service', () => {
  it('rolls automatic dice', () =>
    expect(
      new DiceService(new SequenceRandomSource([6, 1])).roll({
        count: 2,
        sides: 6,
        modifier: 2,
      }),
    ).toMatchObject({ ok: true, value: { total: 9, origin: 'automatic' } }));
  it('uses exactly two dice for a critical', () => {
    const service = new DiceService(new SequenceRandomSource([10, 10, 5]));
    expect(service.rollCritical()).toMatchObject({
      ok: true,
      value: { total: 20 },
    });
    expect(service.rollCritical()).toMatchObject({
      ok: true,
      value: { total: 5 },
    });
  });
  it('reports exhausted randomness', () =>
    expect(
      new DiceService(new SequenceRandomSource([])).rollCritical(),
    ).toMatchObject({ ok: false, error: { code: 'DEPENDENCY_ERROR' } }));
  it('manual input needs no randomness', () =>
    expect(
      new DiceService(new SequenceRandomSource([])).manual(
        { count: 1, sides: 100, modifier: 0 },
        [100],
      ),
    ).toMatchObject({ ok: true, value: { total: 100 } }));
  it('rejects invalid expressions before consuming randomness', () => {
    const service = new DiceService(new SequenceRandomSource([5]));
    expect(service.roll({ count: 0, sides: 6, modifier: 0 }).ok).toBe(false);
    expect(service.rollCritical()).toMatchObject({
      ok: true,
      value: { total: 5 },
    });
  });
});
