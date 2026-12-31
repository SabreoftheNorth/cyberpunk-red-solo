import {
  resolveClosedQuestion,
  validateClosedQuestion,
} from '@domain/oracle/index';
import type {
  ClosedQuestionInput,
  ClosedQuestionResult,
} from '@domain/oracle/index';
import type { DiceService } from '@application/dice/dice-service';
import { fromDomainResult } from '@application/shared/application-result';
import type { ApplicationResult } from '@application/shared/application-result';
export class ClosedQuestionService {
  constructor(private readonly dice: DiceService) {}
  roll(input: ClosedQuestionInput): ApplicationResult<ClosedQuestionResult> {
    const validated = validateClosedQuestion(input);
    if (!validated.ok) return fromDomainResult(validated);
    const rolled = this.dice.roll({ count: 1, sides: 100, modifier: 0 });
    if (!rolled.ok) return rolled;
    return fromDomainResult(
      resolveClosedQuestion(validated.value, rolled.value.total, 'automatic'),
    );
  }
  manual(
    input: ClosedQuestionInput,
    roll: number,
  ): ApplicationResult<ClosedQuestionResult> {
    return fromDomainResult(resolveClosedQuestion(input, roll, 'manual'));
  }
}
