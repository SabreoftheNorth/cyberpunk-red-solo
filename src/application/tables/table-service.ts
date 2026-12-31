import type { DiceService } from '@application/dice/dice-service';
import {
  fromDomainResult,
  applicationSuccess,
} from '@application/shared/application-result';
import type { ApplicationResult } from '@application/shared/application-result';
import { validateTable, resolveTable } from '@domain/tables/index';
import type { TableDefinition, TableResult } from '@domain/tables/index';

export type TableRollInput =
  | { readonly mode: 'automatic' }
  | { readonly mode: 'manual'; readonly values: readonly number[] };
export interface TableRequest {
  readonly table: TableDefinition;
  readonly dice: TableRollInput;
}
export class TableService {
  constructor(private readonly dice: DiceService) {}
  roll(
    table: TableDefinition,
    input: TableRollInput,
  ): ApplicationResult<TableResult> {
    const validated = validateTable(table);
    if (!validated.ok) return fromDomainResult(validated);
    const roll =
      input.mode === 'manual'
        ? this.dice.manual(validated.value.expression, input.values)
        : this.dice.roll(validated.value.expression);
    if (!roll.ok) return roll;
    return fromDomainResult(resolveTable(validated.value, roll.value));
  }
  rollMany(
    requests: readonly TableRequest[],
  ): ApplicationResult<readonly TableResult[]> {
    // Validate every definition and manual input before consuming randomness.
    for (const request of requests) {
      const validated = validateTable(request.table);
      if (!validated.ok) return fromDomainResult(validated);
      if (request.dice.mode === 'manual') {
        const manual = this.dice.manual(
          validated.value.expression,
          request.dice.values,
        );
        if (!manual.ok) return manual;
      }
    }
    const results: TableResult[] = [];
    for (const request of requests) {
      const result = this.roll(request.table, request.dice);
      if (!result.ok) return result;
      results.push(result.value);
    }
    return applicationSuccess(results);
  }
}
