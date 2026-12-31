import { resolveCriticalD10 } from '@domain/dice/index';
import type { CriticalD10 } from '@domain/dice/index';
import { createDomainError } from '@domain/shared/domain-error';
import { failure, success } from '@domain/shared/result';
import type { Result } from '@domain/shared/result';

export const DIFFICULTY_VALUES = {
  simple: 9,
  everyday: 13,
  difficult: 15,
  professional: 17,
  heroic: 21,
  incredible: 24,
  legendary: 29,
} as const;
export interface CheckModifier {
  readonly label: string;
  readonly value: number;
}
export interface CheckInput {
  readonly stat: number;
  readonly skill: number;
  readonly modifiers: readonly CheckModifier[];
  readonly complementary: boolean;
  readonly extraTime: boolean;
  readonly luckAvailable: number;
  readonly luckSpent: number;
}
export interface PreparedCheck extends CheckInput {
  readonly base: number;
  readonly modifierTotal: number;
  readonly bonusTotal: number;
  readonly luckRemaining: number;
}
export interface CheckBreakdown extends PreparedCheck {
  readonly dice: CriticalD10;
  readonly total: number;
}
export interface DVCheckResult {
  readonly check: CheckBreakdown;
  readonly dv: number;
  readonly succeeded: boolean;
  readonly margin: number;
}
export interface OpposedCheckResult {
  readonly attacker: CheckBreakdown;
  readonly defender: CheckBreakdown;
  readonly winner: 'attacker' | 'defender';
  readonly margin: number;
}
const invalid = (message: string) =>
  failure(createDomainError('VALIDATION_ERROR', message));
const bounded = (n: number) =>
  Number.isSafeInteger(n) && Math.abs(n) <= 1000000;
export function validateDV(dv: number): Result<number> {
  return bounded(dv) ? success(dv) : invalid('Invalid difficulty value.');
}
export function prepareCheck(input: CheckInput): Result<PreparedCheck> {
  if (
    ![input.stat, input.skill, input.luckAvailable, input.luckSpent].every(
      (n) => bounded(n) && n >= 0,
    ) ||
    input.luckSpent > input.luckAvailable ||
    typeof input.complementary !== 'boolean' ||
    typeof input.extraTime !== 'boolean' ||
    !Array.isArray(input.modifiers) ||
    input.modifiers.length > 100 ||
    Array.from(input.modifiers).some(
      (m) =>
        !m ||
        typeof m.label !== 'string' ||
        !m.label.trim() ||
        !bounded(m.value),
    )
  )
    return invalid('Invalid check inputs.');
  const modifiers = input.modifiers.map((m) => ({
    label: m.label.trim(),
    value: m.value,
  }));
  return success({
    stat: input.stat,
    skill: input.skill,
    modifiers,
    complementary: input.complementary,
    extraTime: input.extraTime,
    luckAvailable: input.luckAvailable,
    luckSpent: input.luckSpent,
    base: input.stat + input.skill,
    modifierTotal: modifiers.reduce((sum, m) => sum + m.value, 0),
    bonusTotal: Number(input.complementary) + Number(input.extraTime),
    luckRemaining: input.luckAvailable - input.luckSpent,
  });
}
export function resolveCheck(
  input: CheckInput,
  dice: CriticalD10,
): Result<CheckBreakdown> {
  const prepared = prepareCheck(input);
  if (!prepared.ok) return prepared;
  const verified = resolveCriticalD10(
    dice.initial,
    dice.additional,
    dice.origin,
  );
  if (!verified.ok) return verified;
  if (
    verified.value.total !== dice.total ||
    verified.value.critical !== dice.critical
  )
    return invalid('Inconsistent critical dice result.');
  const p = prepared.value;
  return success({
    ...p,
    dice: verified.value,
    total:
      p.base +
      p.modifierTotal +
      p.bonusTotal +
      p.luckSpent +
      verified.value.total,
  });
}
export function resolveDVCheck(
  input: CheckInput,
  dice: CriticalD10,
  dv: number,
): Result<DVCheckResult> {
  const target = validateDV(dv);
  if (!target.ok) return target;
  const check = resolveCheck(input, dice);
  if (!check.ok) return check;
  const margin = check.value.total - dv;
  return success({ check: check.value, dv, succeeded: margin > 0, margin });
}
export function resolveOpposedCheck(
  attacker: CheckInput,
  attackerDice: CriticalD10,
  defender: CheckInput,
  defenderDice: CriticalD10,
): Result<OpposedCheckResult> {
  const a = resolveCheck(attacker, attackerDice);
  if (!a.ok) return a;
  const d = resolveCheck(defender, defenderDice);
  if (!d.ok) return d;
  const margin = a.value.total - d.value.total;
  return success({
    attacker: a.value,
    defender: d.value,
    winner: margin > 0 ? 'attacker' : 'defender',
    margin,
  });
}
