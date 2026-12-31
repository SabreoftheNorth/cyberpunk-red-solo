import { describe, expect, it, vi } from 'vitest';
import { DiceService } from '@application/dice/dice-service';
import { ClosedQuestionService } from '@application/oracle/closed-question-service';
const input = { question: 'Is the door open?', probability: 'likely' } as const;
describe('closed question service', () => {
  it('rolls exactly one ordinary d100', () => {
    const nextInteger = vi.fn(() => 56);
    const service = new ClosedQuestionService(new DiceService({ nextInteger }));
    expect(service.roll(input)).toMatchObject({
      ok: true,
      value: { roll: 56, outcome: 'yes', origin: 'automatic' },
    });
    expect(nextInteger).toHaveBeenCalledExactlyOnceWith(1, 100);
  });
  it('manual resolution consumes no randomness', () => {
    const nextInteger = vi.fn(() => 1);
    const service = new ClosedQuestionService(new DiceService({ nextInteger }));
    expect(service.manual(input, 10)).toMatchObject({
      ok: true,
      value: { roll: 10, outcome: 'no', origin: 'manual' },
    });
    expect(nextInteger).not.toHaveBeenCalled();
  });
  it('validates before rolling', () => {
    const nextInteger = vi.fn(() => 1);
    const service = new ClosedQuestionService(new DiceService({ nextInteger }));
    expect(service.roll({ ...input, question: '' }).ok).toBe(false);
    expect(nextInteger).not.toHaveBeenCalled();
  });
  it('propagates randomness failures', () => {
    const service = new ClosedQuestionService(
      new DiceService({
        nextInteger: () => {
          throw new Error('unavailable');
        },
      }),
    );
    expect(service.roll(input)).toMatchObject({
      ok: false,
      error: { code: 'DEPENDENCY_ERROR' },
    });
  });
  it('rejects invalid generated dice', () => {
    const service = new ClosedQuestionService(
      new DiceService({ nextInteger: () => 101 }),
    );
    expect(service.roll(input).ok).toBe(false);
  });
});
