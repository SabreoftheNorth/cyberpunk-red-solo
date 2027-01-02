import {
  MAX_TABLE_DEPTH,
  selectEntry,
  resolveTable,
} from '@domain/tables/index';
import type { TableResult, ChosenEntry } from '@domain/tables/index';

export type ContentClassification = 'official' | 'custom' | 'homebrew';
export interface PackSnapshot {
  readonly packId: string;
  readonly packTitle: string;
  readonly packVersion: number;
  readonly classification: ContentClassification;
}
export type Step = TableResult | ChosenEntry;
// Child steps share the root's immutable pack identity.
export type Resolution<T extends Step = Step> = T & {
  readonly pack?: PackSnapshot;
  readonly steps?: readonly Step[];
  readonly skipped?: true;
};
export interface OraclePrompt {
  readonly packId: string;
  readonly classification: ContentClassification;
  readonly attempts: readonly Resolution<TableResult>[];
}
export interface OpenQuestionResult {
  readonly question: string;
  readonly prompts: readonly OraclePrompt[];
  readonly interpretation: string;
}
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value !== null && typeof value === 'object')
    return (
      '{' +
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => JSON.stringify(k) + ':' + canonical(v))
        .join(',') +
      '}'
    );
  return JSON.stringify(value) ?? 'undefined';
}
// Validate a snapshot without depending on the currently imported library.
function validStep(r: Step): boolean {
  const { count, sides, modifier } = r.table.expression;
  const min = count + modifier;
  const max = count * sides + modifier;
  const entries = [r.entry];
  const filler = (lo: number, hi: number, id: string) => ({
    id,
    min: lo,
    max: hi,
    text: 'Validation placeholder',
  });
  if (r.entry.min > min)
    entries.push(
      filler(
        min,
        r.entry.min - 1,
        r.entry.id === 'validation-low'
          ? 'validation-low-alt'
          : 'validation-low',
      ),
    );
  if (r.entry.max < max)
    entries.push(
      filler(
        r.entry.max + 1,
        max,
        r.entry.id === 'validation-high'
          ? 'validation-high-alt'
          : 'validation-high',
      ),
    );
  const resolved =
    r.roll === null
      ? selectEntry({ ...r.table, entries }, r.entry.id)
      : resolveTable({ ...r.table, entries }, r.roll);
  return resolved.ok && canonical(resolved.value) === canonical(r);
}
function validPack(p: PackSnapshot) {
  return (
    !!p &&
    typeof p.packId === 'string' &&
    /^[a-z0-9][a-z0-9._-]{0,127}$/.test(p.packId) &&
    typeof p.packTitle === 'string' &&
    !!p.packTitle.trim() &&
    p.packTitle.length <= 200 &&
    Number.isSafeInteger(p.packVersion) &&
    p.packVersion > 0 &&
    ['official', 'custom', 'homebrew'].includes(p.classification)
  );
}
export function validTableSnapshot(r: Resolution, version: number) {
  const { pack, steps, skipped, ...root } = r;
  if (version === 1)
    return (
      !('pack' in r || 'steps' in r || 'skipped' in r) &&
      !!root.roll &&
      !root.entry.link &&
      validStep(root)
    );
  if (!pack || !validPack(pack) || !validStep(root)) return false;
  if (
    steps !== undefined &&
    (!Array.isArray(steps) || !steps.length || steps.length >= MAX_TABLE_DEPTH)
  )
    return false;
  const seen = new Set([root.table.id]);
  let link = root.entry.link;
  let last = root;
  for (const step of steps ?? []) {
    if (
      !link ||
      step.table.id !== link.tableId ||
      step.table.version !== link.version ||
      seen.has(step.table.id) ||
      !validStep(step)
    )
      return false;
    seen.add(step.table.id);
    link = step.entry.link;
    last = step;
  }
  // Even a pending target must fit the graph. Automatic required rolls
  // are recorded together and cannot terminate in a waiting state.
  if (
    link &&
    (seen.size >= MAX_TABLE_DEPTH ||
      seen.has(link.tableId) ||
      (link.mode === 'required' && last.roll?.origin === 'automatic'))
  )
    return false;
  return (
    skipped === undefined ||
    (skipped === true && !!link && link.mode !== 'required')
  );
}
export function validOpenSnapshot(
  r: OpenQuestionResult,
  version: number,
): boolean {
  return (
    typeof r.question === 'string' &&
    r.question.trim() === r.question &&
    r.question.length > 0 &&
    r.question.length <= 10000 &&
    typeof r.interpretation === 'string' &&
    r.interpretation.length <= 10000 &&
    Array.isArray(r.prompts) &&
    r.prompts.length >= 1 &&
    r.prompts.length <= 100 &&
    r.prompts.every(
      (p) =>
        /^[a-z0-9][a-z0-9._-]{0,127}$/.test(p.packId) &&
        typeof p.packId === 'string' &&
        ['official', 'custom', 'homebrew'].includes(p.classification) &&
        Array.isArray(p.attempts) &&
        p.attempts.length >= 1 &&
        p.attempts.length <= 100 &&
        p.attempts.every(
          (a: Resolution) =>
            !!a.roll &&
            validTableSnapshot(a, version) &&
            (version === 1 ||
              (a.pack?.packId === p.packId &&
                a.pack?.classification === p.classification &&
                canonical(a.pack) === canonical(p.attempts[0].pack))) &&
            canonical(a.table) === canonical(p.attempts[0]?.table),
        ),
    )
  );
}
