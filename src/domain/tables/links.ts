import type { TableDefinition } from './table';
import { createDomainError } from '@domain/shared/domain-error';
import { failure, success } from '@domain/shared/result';
import type { Result } from '@domain/shared/result';

export const MAX_TABLE_DEPTH = 8;
export type TableLink = {
  readonly tableId: string;
  readonly version: number;
} & (
  | { readonly mode: 'required' | 'optional' }
  | { readonly mode: 'conditional'; readonly condition: string }
);
export function validLink(link: TableLink) {
  return (
    !!link &&
    typeof link.tableId === 'string' &&
    /^[a-z0-9][a-z0-9._-]{0,127}$/.test(link.tableId) &&
    Number.isSafeInteger(link.version) &&
    link.version >= 1 &&
    (link.mode === 'conditional'
      ? typeof link.condition === 'string' &&
        !!link.condition.trim() &&
        link.condition.length <= 500
      : (link.mode === 'required' || link.mode === 'optional') &&
        !('condition' in link))
  );
}

// A link always targets an exact revision in this pack. Memoize the
// longest suffix, so a shared child cannot hide an overlong path.
export function validateLinks(
  tables: readonly TableDefinition[],
): Result<void> {
  const byId = new Map(tables.map((t) => [t.id, t]));
  const heights = new Map<string, number>();
  const path = new Set<string>();
  const invalid = (message: string) =>
    failure(createDomainError('VALIDATION_ERROR', message));
  function visit(table: TableDefinition): Result<number> {
    if (path.has(table.id))
      return invalid('Circular table link at ' + table.id);
    if (path.size >= MAX_TABLE_DEPTH)
      return invalid('Table chain exceeds eight steps.');
    const known = heights.get(table.id);
    if (known) return success(known);
    path.add(table.id);
    let height = 1;
    for (const { link } of table.entries) {
      if (!link) continue;
      const child = byId.get(link.tableId);
      if (!validLink(link) || !child || child.version !== link.version)
        return invalid('Missing or incompatible linked table in ' + table.id);
      const result = visit(child);
      if (!result.ok) return result;
      height = Math.max(height, result.value + 1);
      if (height > MAX_TABLE_DEPTH)
        return invalid('Table chain exceeds eight steps.');
    }
    path.delete(table.id);
    heights.set(table.id, height);
    return success(height);
  }
  for (const table of tables) {
    const result = visit(table);
    if (!result.ok) return result;
  }
  return success(undefined);
}
