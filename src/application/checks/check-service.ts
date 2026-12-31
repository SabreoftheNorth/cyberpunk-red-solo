import {
  prepareCheck,
  validateDV,
  resolveDVCheck,
  resolveOpposedCheck,
} from '@domain/checks/index';
import type {
  CheckInput,
  DVCheckResult,
  OpposedCheckResult,
} from '@domain/checks/index';
import type { CriticalD10 } from '@domain/dice/index';
import type { DiceService } from '@application/dice/dice-service';
import { fromDomainResult } from '@application/shared/application-result';
import type { ApplicationResult } from '@application/shared/application-result';
export type CheckDiceInput =
  | { readonly mode: 'automatic' }
  | {
      readonly mode: 'manual';
      readonly initial: number;
      readonly additional: number | null;
    };
export class CheckService {
  constructor(private readonly dice: DiceService) {}
  private roll(input: CheckDiceInput): ApplicationResult<CriticalD10> {
    return input.mode === 'manual'
      ? this.dice.manualCritical(input.initial, input.additional)
      : this.dice.rollCritical();
  }
  dv(
    input: CheckInput,
    dv: number,
    dice: CheckDiceInput,
  ): ApplicationResult<DVCheckResult> {
    const prepared = prepareCheck(input);
    if (!prepared.ok) return fromDomainResult(prepared);
    const target = validateDV(dv);
    if (!target.ok) return fromDomainResult(target);
    const roll = this.roll(dice);
    if (!roll.ok) return roll;
    return fromDomainResult(resolveDVCheck(prepared.value, roll.value, dv));
  }
  opposed(
    attacker: CheckInput,
    attackerDice: CheckDiceInput,
    defender: CheckInput,
    defenderDice: CheckDiceInput,
  ): ApplicationResult<OpposedCheckResult> {
    const a = prepareCheck(attacker);
    if (!a.ok) return fromDomainResult(a);
    const d = prepareCheck(defender);
    if (!d.ok) return fromDomainResult(d);
    // Validate manual dice before consuming automatic randomness.
    for (const input of [attackerDice, defenderDice]) {
      if (input.mode === 'manual') {
        const result = this.roll(input);
        if (!result.ok) return result;
      }
    }
    const ar = this.roll(attackerDice);
    if (!ar.ok) return ar;
    const dr = this.roll(defenderDice);
    if (!dr.ok) return dr;
    return fromDomainResult(
      resolveOpposedCheck(a.value, ar.value, d.value, dr.value),
    );
  }
}
