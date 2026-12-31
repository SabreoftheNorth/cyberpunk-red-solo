import { createDomainError } from '@domain/shared/domain-error';
import { failure, success } from '@domain/shared/result';
import type { Result } from '@domain/shared/result';
import type { RollOrigin } from '@domain/dice/index';

export const ORACLE_PROBABILITIES = [
  'certain',
  'likely',
  '50/50',
  'unlikely',
  'impossible',
] as const;
export type OracleProbability = (typeof ORACLE_PROBABILITIES)[number];
export const ORACLE_OUTCOMES = [
  'no',
  'no-with-complication',
  'complicated',
  'yes-with-complication',
  'yes',
] as const;
export type OracleOutcome = (typeof ORACLE_OUTCOMES)[number];
const thresholds: Record<OracleProbability, readonly number[]> = {
  certain: [5, 10, 15, 40, 100],
  likely: [15, 25, 35, 55, 100],
  '50/50': [20, 30, 40, 60, 100],
  unlikely: [40, 55, 65, 75, 100],
  impossible: [75, 85, 90, 95, 100],
};
export interface ClosedQuestionInput {
  readonly question: string;
  readonly probability: OracleProbability;
}
export interface ClosedQuestionResult extends ClosedQuestionInput {
  readonly roll: number;
  readonly origin: RollOrigin;
  readonly outcome: OracleOutcome;
}
export function validateClosedQuestion(
  input: ClosedQuestionInput,
): Result<ClosedQuestionInput> {
  if (
    typeof input.question !== 'string' ||
    !input.question.trim() ||
    input.question.trim().length > 10000 ||
    !ORACLE_PROBABILITIES.includes(input.probability)
  ) {
    return failure(
      createDomainError('VALIDATION_ERROR', 'Invalid closed question.'),
    );
  }
  return success({
    question: input.question.trim(),
    probability: input.probability,
  });
}
export function resolveClosedQuestion(
  input: ClosedQuestionInput,
  roll: number,
  origin: RollOrigin,
): Result<ClosedQuestionResult> {
  const validated = validateClosedQuestion(input);
  if (!validated.ok) return validated;
  if (
    !Number.isInteger(roll) ||
    roll < 1 ||
    roll > 100 ||
    (origin !== 'automatic' && origin !== 'manual')
  ) {
    return failure(
      createDomainError('VALIDATION_ERROR', 'Invalid oracle roll.'),
    );
  }
  const outcome =
    ORACLE_OUTCOMES[
      thresholds[validated.value.probability].findIndex(
        (limit) => roll <= limit,
      )
    ];
  if (outcome === undefined)
    return failure(
      createDomainError('INVARIANT_VIOLATION', 'Missing oracle outcome.'),
    );
  return success({ ...validated.value, roll, origin, outcome });
}
