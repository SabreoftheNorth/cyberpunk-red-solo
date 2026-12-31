import {
  resolveDice,
  resolveCriticalD10,
  validateDiceExpression,
} from '@domain/dice/index';
import type { DiceExpression, DiceRoll, CriticalD10 } from '@domain/dice/index';
import type { RandomSourcePort } from '@application/ports/random-source.port';
import {
  applicationFailure,
  fromDomainResult,
} from '@application/shared/application-result';
import type { ApplicationResult } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

export class DiceService {
  constructor(private readonly random: RandomSourcePort) {}
  roll(input: DiceExpression): ApplicationResult<DiceRoll> {
    const validated = validateDiceExpression(input);
    if (!validated.ok) return fromDomainResult(validated);
    try {
      const values = Array.from({ length: input.count }, () =>
        this.random.nextInteger(1, input.sides),
      );
      return fromDomainResult(resolveDice(input, values, 'automatic'));
    } catch {
      return applicationFailure(
        createApplicationError('DEPENDENCY_ERROR', 'Dice generation failed.'),
      );
    }
  }
  manual(
    input: DiceExpression,
    values: readonly number[],
  ): ApplicationResult<DiceRoll> {
    return fromDomainResult(resolveDice(input, values, 'manual'));
  }
  rollCritical(): ApplicationResult<CriticalD10> {
    try {
      const initial = this.random.nextInteger(1, 10);
      const additional =
        initial === 1 || initial === 10 ? this.random.nextInteger(1, 10) : null;
      return fromDomainResult(
        resolveCriticalD10(initial, additional, 'automatic'),
      );
    } catch {
      return applicationFailure(
        createApplicationError('DEPENDENCY_ERROR', 'Dice generation failed.'),
      );
    }
  }
  manualCritical(
    initial: number,
    additional: number | null,
  ): ApplicationResult<CriticalD10> {
    return fromDomainResult(resolveCriticalD10(initial, additional, 'manual'));
  }
}
