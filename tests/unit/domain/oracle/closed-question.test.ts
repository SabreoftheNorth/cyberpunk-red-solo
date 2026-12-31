import { describe, expect, it } from 'vitest';
import {
  resolveClosedQuestion,
  ORACLE_PROBABILITIES,
} from '@domain/oracle/index';
import type { OracleProbability, OracleOutcome } from '@domain/oracle/index';
const expected: Record<OracleProbability, readonly [number, OracleOutcome][]> =
  {
    certain: [
      [5, 'no'],
      [5, 'no-with-complication'],
      [5, 'complicated'],
      [25, 'yes-with-complication'],
      [60, 'yes'],
    ],
    likely: [
      [15, 'no'],
      [10, 'no-with-complication'],
      [10, 'complicated'],
      [20, 'yes-with-complication'],
      [45, 'yes'],
    ],
    '50/50': [
      [20, 'no'],
      [10, 'no-with-complication'],
      [10, 'complicated'],
      [20, 'yes-with-complication'],
      [40, 'yes'],
    ],
    unlikely: [
      [40, 'no'],
      [15, 'no-with-complication'],
      [10, 'complicated'],
      [10, 'yes-with-complication'],
      [25, 'yes'],
    ],
    impossible: [
      [75, 'no'],
      [10, 'no-with-complication'],
      [5, 'complicated'],
      [5, 'yes-with-complication'],
      [5, 'yes'],
    ],
  };
describe('closed question oracle', () => {
  for (const probability of ORACLE_PROBABILITIES) {
    const outcomes = expected[probability].flatMap(([count, outcome]) =>
      Array.from({ length: count }, () => outcome),
    );
    expect(outcomes).toHaveLength(100);
    outcomes.forEach((outcome, index) => {
      it(`${probability}: ${index + 1} gives ${outcome}`, () => {
        expect(
          resolveClosedQuestion(
            { question: ' Is the door open? ', probability },
            index + 1,
            'manual',
          ),
        ).toEqual({
          ok: true,
          value: {
            question: 'Is the door open?',
            probability,
            roll: index + 1,
            origin: 'manual',
            outcome,
          },
        });
      });
    });
  }
  it.each([0, 101, 1.5, NaN, Infinity])('rejects roll %s', (roll) =>
    expect(
      resolveClosedQuestion(
        { question: 'Open?', probability: 'likely' },
        roll,
        'manual',
      ).ok,
    ).toBe(false),
  );
  it.each(['', '   ', 'x'.repeat(10001)])(
    'rejects invalid question',
    (question) =>
      expect(
        resolveClosedQuestion({ question, probability: 'likely' }, 50, 'manual')
          .ok,
      ).toBe(false),
  );
  it('rejects invalid probability', () =>
    expect(
      resolveClosedQuestion(
        { question: 'Open?', probability: 'unknown' as OracleProbability },
        50,
        'manual',
      ).ok,
    ).toBe(false));
});
