import { validLink } from './links';
import type { TableLink } from './links';
import { resolveDice, validateDiceExpression } from '@domain/dice/index';
import type { DiceExpression, DiceRoll } from '@domain/dice/index';
import { createDomainError } from '@domain/shared/domain-error';
import { failure, success } from '@domain/shared/result';
import type { Result } from '@domain/shared/result';

export interface TableEntry {
  readonly id: string;
  readonly min: number;
  readonly max: number;
  readonly text: string;
  readonly link?: TableLink | undefined;
}
export interface TableDefinition {
  readonly id: string;
  readonly version: number;
  readonly title: string;
  readonly category: string;
  readonly source: string;
  readonly expression: DiceExpression;
  readonly entries: readonly TableEntry[];
}
export interface TableResult {
  readonly table: Omit<TableDefinition, 'entries'>;
  readonly entry: TableEntry;
  readonly roll: DiceRoll;
}
const invalid = (message: string) =>
  failure(createDomainError('VALIDATION_ERROR', message));
const validText = (value: string, max: number) =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const validId = (value: string) =>
  typeof value === 'string' && /^[a-z0-9][a-z0-9._-]{0,127}$/.test(value);

export function validateTable(input: TableDefinition): Result<TableDefinition> {
  if (
    !validId(input.id) ||
    !Number.isSafeInteger(input.version) ||
    input.version < 1 ||
    !validText(input.title, 200) ||
    !validText(input.category, 200) ||
    !validText(input.source, 1000)
  )
    return invalid('Invalid table metadata.');
  const expression = validateDiceExpression(input.expression);
  if (!expression.ok) return expression;
  const { count, sides, modifier } = expression.value;
  const min = count + modifier;
  const max = count * sides + modifier;
  if (
    !Array.isArray(input.entries) ||
    input.entries.length < 1 ||
    input.entries.length > count * (sides - 1) + 1
  )
    return invalid('Invalid table entry count.');
  const ids = new Set<string>();
  const entries: TableEntry[] = [];
  for (const entry of input.entries) {
    if (
      !entry ||
      (entry.link !== undefined && !validLink(entry.link)) ||
      !validId(entry.id) ||
      ids.has(entry.id) ||
      !validText(entry.text, 10000) ||
      !Number.isSafeInteger(entry.min) ||
      !Number.isSafeInteger(entry.max) ||
      entry.min < min ||
      entry.max > max ||
      entry.min > entry.max
    )
      return invalid('Invalid table entry.');
    ids.add(entry.id);
    entries.push({
      id: entry.id,
      min: entry.min,
      max: entry.max,
      text: entry.text,
      ...(entry.link ? { link: { ...entry.link } } : {}),
    });
  }
  entries.sort((a, b) => a.min - b.min);
  let next = min;
  for (const entry of entries) {
    if (entry.min !== next)
      return invalid('Table ranges overlap or contain a gap.');
    next = entry.max + 1;
  }
  if (entries[entries.length - 1]?.max !== max)
    return invalid('Table does not cover all possible totals.');
  return success({
    id: input.id,
    version: input.version,
    title: input.title,
    category: input.category,
    source: input.source,
    expression: expression.value,
    entries,
  });
}

export function resolveTable(
  input: TableDefinition,
  roll: DiceRoll,
): Result<TableResult> {
  const validated = validateTable(input);
  if (!validated.ok) return validated;
  const { entries, ...table } = validated.value;
  const canonical = resolveDice(table.expression, roll.values, roll.origin);
  if (!canonical.ok) return canonical;
  if (
    roll.expression.count !== table.expression.count ||
    roll.expression.sides !== table.expression.sides ||
    roll.expression.modifier !== table.expression.modifier ||
    roll.total !== canonical.value.total ||
    roll.subtotal !== canonical.value.subtotal
  )
    return invalid('Roll does not match table dice expression or results.');
  const entry = entries.find(
    (item) =>
      item.min <= canonical.value.total && item.max >= canonical.value.total,
  );
  if (!entry) return invalid('No matching table entry.');
  return success({ table, entry, roll: canonical.value });
}

export interface ChosenEntry {
  readonly table: TableResult['table'];
  readonly entry: TableEntry;
  readonly origin: 'selected';
  readonly roll: null;
}
export function selectEntry(
  input: TableDefinition,
  id: string,
): Result<ChosenEntry> {
  const valid = validateTable(input);
  if (!valid.ok) return valid;
  const { entries, ...table } = valid.value;
  const entry = entries.find((e) => e.id === id);
  if (!entry) return invalid('Unknown entry in selected table.');
  return success({ table, entry, origin: 'selected', roll: null });
}
