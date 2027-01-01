import { createApplicationError } from '@application/shared/application-error';
import type { ContentLibrary, LibraryTable } from './content-library.port';
import { provenance, pendingLink, samePack } from './resolution';
import type { Resolution, Step } from './resolution';
import { selectEntry, MAX_TABLE_DEPTH } from '@domain/tables/index';
import type { DiceService } from '@application/dice/dice-service';
import {
  applicationFailure,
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
export type EntryInput =
  TableRollInput | { readonly mode: 'selected'; readonly entryId: string };
export type FollowInput = EntryInput | { readonly mode: 'skip' };
const invalid = (message: string) =>
  applicationFailure(createApplicationError('VALIDATION_ERROR', message));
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

  private step(
    table: LibraryTable,
    input: EntryInput,
  ): ApplicationResult<Step> {
    return input.mode === 'selected'
      ? fromDomainResult(selectEntry(table.definition, input.entryId))
      : this.roll(table.definition, input);
  }
  start(
    library: ContentLibrary,
    id: string,
    input: EntryInput,
  ): ApplicationResult<Resolution> {
    const table = library.get(id);
    if (!table) return invalid('Table unavailable.');
    const first = this.step(table, input);
    if (!first.ok) return first;
    return this.complete(library, table, first.value);
  }
  complete<T extends Step>(
    library: ContentLibrary,
    table: LibraryTable,
    first: T,
  ): ApplicationResult<Resolution<T>> {
    const root = { ...first, pack: provenance(table) };
    if (
      first.roll?.origin === 'automatic' &&
      first.entry.link?.mode === 'required'
    )
      return this.follow<T>(library, root, { mode: 'automatic' });
    return applicationSuccess(root);
  }
  follow<T extends Step>(
    library: ContentLibrary,
    previous: Resolution<T>,
    input: FollowInput,
  ): ApplicationResult<Resolution<T>> {
    const { pack } = previous;
    const steps = [...(previous.steps ?? [])];
    const visited = new Set([
      previous.table.id,
      ...steps.map((s) => s.table.id),
    ]);
    let link = pendingLink(previous);
    if (!pack || !link || visited.size !== steps.length + 1)
      return invalid('No valid follow-up available.');
    if (input.mode === 'skip') {
      if (link.mode === 'required')
        return invalid('Required steps cannot be skipped.');
      return applicationSuccess({ ...previous, skipped: true as const });
    }
    do {
      if (visited.size >= MAX_TABLE_DEPTH || visited.has(link.tableId))
        return invalid('Circular or overlong table chain.');
      const table = library.get(link.tableId);
      if (
        !table ||
        table.definition.version !== link.version ||
        !samePack(table, pack)
      )
        return invalid('Linked table or original pack revision unavailable.');
      const next = this.step(table, input);
      if (!next.ok) return next;
      steps.push(next.value);
      visited.add(link.tableId);
      link = next.value.entry.link;
    } while (input.mode === 'automatic' && link?.mode === 'required');
    return applicationSuccess({ ...previous, steps });
  }
}
