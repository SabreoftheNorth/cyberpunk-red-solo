import type { PackSnapshot, Resolution, Step } from '@domain/tables/snapshots';
export type { PackSnapshot, Resolution, Step } from '@domain/tables/snapshots';
import type { LibraryTable } from './content-library.port';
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
