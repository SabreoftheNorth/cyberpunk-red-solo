import type { TableResult, ChosenEntry } from '@domain/tables/index';
import type { LibraryTable } from './content-library.port';

export type PackSnapshot = Pick<
  LibraryTable,
  'packId' | 'packTitle' | 'packVersion' | 'classification'
>;
export type Step = TableResult | ChosenEntry;
// Child steps share the root's immutable pack identity.
export type Resolution<T extends Step = Step> = T & {
  readonly pack?: PackSnapshot;
  readonly steps?: readonly Step[];
  readonly skipped?: true;
};
export function provenance({
  packId,
  packTitle,
  packVersion,
  classification,
}: LibraryTable): PackSnapshot {
  return { packId, packTitle, packVersion, classification };
}
export function lastStep(r: Resolution): Step {
  return r.steps?.at(-1) ?? r;
}
export function pendingLink(r: Resolution) {
  return r.skipped ? undefined : lastStep(r).entry.link;
}

export function samePack(table: LibraryTable, pack: PackSnapshot | undefined) {
  return (
    !!pack &&
    table.packId === pack.packId &&
    table.packTitle === pack.packTitle &&
    table.packVersion === pack.packVersion &&
    table.classification === pack.classification
  );
}
