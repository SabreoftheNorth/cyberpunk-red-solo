import { createDomainError } from '@domain/shared/domain-error';
import { failure, success } from '@domain/shared/result';
import type { Result } from '@domain/shared/result';

export type DieSides = 6 | 10 | 100;
export type RollOrigin = 'automatic' | 'manual';
export interface DiceExpression {
  readonly count: number;
  readonly sides: DieSides;
  readonly modifier: number;
}
export interface DiceRoll {
  readonly expression: DiceExpression;
  readonly values: readonly number[];
  readonly subtotal: number;
  readonly total: number;
  readonly origin: RollOrigin;
}
export const MAX_DICE_COUNT = 100;
export function validateDiceExpression(
  input: DiceExpression,
): Result<DiceExpression> {
  if (
    !Number.isSafeInteger(input.count) ||
    input.count < 1 ||
    input.count > MAX_DICE_COUNT ||
    ![6, 10, 100].includes(input.sides) ||
    !Number.isSafeInteger(input.modifier) ||
    !Number.isSafeInteger(input.modifier + input.count * input.sides)
  ) {
    return failure(
      createDomainError('VALIDATION_ERROR', 'Invalid dice expression.'),
    );
  }
  return success({
    count: input.count,
    sides: input.sides,
    modifier: input.modifier,
  });
}
export function parseDiceExpression(text: string): Result<DiceExpression> {
  const match = /^(\d*)d(6|10|100)([+-]\d+)?$/i.exec(text.replace(/\s+/g, ''));
  if (!match)
    return failure(
      createDomainError('VALIDATION_ERROR', 'Invalid dice notation.'),
    );
  return validateDiceExpression({
    count: Number(match[1] || 1),
    sides: Number(match[2]) as DieSides,
    modifier: Number(match[3] || 0),
  });
}
export function resolveDice(
  input: DiceExpression,
  values: readonly number[],
  origin: RollOrigin,
): Result<DiceRoll> {
  const expression = validateDiceExpression(input);
  if (!expression.ok) return expression;
  if (
    (origin !== 'automatic' && origin !== 'manual') ||
    values.length !== input.count ||
    Array.from(values).some(
      (value) =>
        !Number.isSafeInteger(value) || value < 1 || value > input.sides,
    )
  ) {
    return failure(
      createDomainError('VALIDATION_ERROR', 'Invalid dice results.'),
    );
  }
  const subtotal = values.reduce((sum, value) => sum + value, 0);
  return success({
    expression: expression.value,
    values: [...values],
    subtotal,
    total: subtotal + input.modifier,
    origin,
  });
}
export interface CriticalD10 {
  readonly initial: number;
  readonly additional: number | null;
  readonly critical: 'success' | 'failure' | 'none';
  readonly total: number;
  readonly origin: RollOrigin;
}
export function resolveCriticalD10(
  initial: number,
  additional: number | null,
  origin: RollOrigin,
): Result<CriticalD10> {
  const valid = (n: number) => Number.isInteger(n) && n >= 1 && n <= 10;
  const critical =
    initial === 10 ? 'success' : initial === 1 ? 'failure' : 'none';
  if (
    !valid(initial) ||
    (origin !== 'automatic' && origin !== 'manual') ||
    (critical === 'none'
      ? additional !== null
      : additional === null || !valid(additional))
  ) {
    return failure(
      createDomainError('VALIDATION_ERROR', 'Invalid critical d10 results.'),
    );
  }
  return success({
    initial,
    additional,
    critical,
    total:
      initial +
      (critical === 'failure' ? -(additional ?? 0) : (additional ?? 0)),
    origin,
  });
}
