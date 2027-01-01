import { useSyncExternalStore } from 'react';
import type { TableListing } from '@application/tables/content-library.port';
import { useApplication } from '@presentation/providers/use-application';

const empty: readonly TableListing[] = [];
const noop = () => () => {};
export function useCatalog() {
  const { tableLibrary } = useApplication();
  return useSyncExternalStore(
    tableLibrary?.subscribe ?? noop,
    tableLibrary?.catalog ?? (() => empty),
  );
}
export function packList(list: readonly TableListing[]) {
  const packs = new Map<string, { table: TableListing; count: number }>();
  for (const table of list) {
    const current = packs.get(table.packId);
    if (current) current.count++;
    else packs.set(table.packId, { table, count: 1 });
  }
  return [...packs.values()];
}
export function origin(t: TableListing) {
  return t.original
    ? 'Original · unofficial'
    : t.classification === 'official'
      ? 'Declared official · unverified'
      : t.classification;
}
export function notation({
  count,
  sides,
  modifier,
}: TableListing['definition']['expression']) {
  return count + 'd' + sides + (modifier > 0 ? '+' + modifier : modifier || '');
}

// Never assemble a preset across packs. Custom packs retain the legacy
// singular/plural aliases only inside the player's chosen source.
export function promptPreset(list: readonly TableListing[], pack: string) {
  const source = list.filter((t) => !pack || t.packId === pack);
  const first = source[0];
  if (!first || source.some((t) => t.packId !== first.packId)) return null;
  const roles = ['verb', 'noun', 'adjective'];
  const ids: string[] = [];
  for (const [index, role] of roles.entries()) {
    const matches = source.filter(({ definition: t }) => {
      if (first.packId === 'spm.private')
        return (
          first.classification === 'official' &&
          t.id === 'spm.' + role + 's' &&
          notation(t.expression) === '1d100'
        );
      if (first.original) return t.id === 'solo.street-signals.' + index;
      return [t.title, t.category].some((value) =>
        [role, role + 's'].includes(value.trim().toLowerCase()),
      );
    });
    if (
      matches.length !== 1 ||
      !matches[0] ||
      ids.includes(matches[0].definition.id)
    )
      return null;
    ids.push(matches[0].definition.id);
  }
  return ids.map((tableId) => ({ tableId, values: '' }));
}
