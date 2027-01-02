import type {
  ContentLibrary,
  LibraryTable,
} from '../tables/content-library.port';
import { samePack } from '../tables/resolution';
import type { Resolution } from '../tables/resolution';
import { beatExpression } from '@domain/narrative/beat-charts';
import type { BeatType } from '@domain/narrative/beat-charts';
import { validateTable } from '@domain/tables/index';
import {
  applicationSuccess,
  applicationFailure,
} from '../shared/application-result';
import type { ApplicationResult } from '../shared/application-result';
import { createApplicationError } from '../shared/application-error';

// SPM pp. 50–51 and 72–76. Only identifiers and mechanical signatures
// belong here. Pack declarations cannot authenticate the supplied text.
const selectors = {
  employer: [
    'corporate-upscale-people',
    'moderate-community-people',
    'street-combat-zone-people',
    'outskirts-people',
  ],
  item: [
    'corporate-high-tech-items',
    'moderate-community-items',
    'street-combat-zone-items',
    'nomad-outskirts-items',
  ],
} as const;
export type Selector = keyof typeof selectors;
export type OfficialRole =
  | BeatType
  | Selector
  | 'missionType'
  | 'twist'
  | (typeof selectors)[Selector][number];
export type TableChoice =
  | { role: OfficialRole; linked?: boolean }
  | { tableId: string; packId: string };
const titles = {
  hook: 'hooks',
  development: 'developments',
  cliffhanger: 'cliffhangers',
  climax: 'climaxes',
  resolution: 'resolutions',
  employer: 'people-of-night-city-category',
  item: 'mission-items-category',
  missionType: 'mission-types',
  twist: 'plot-twists',
};
function signature(role: OfficialRole) {
  switch (role) {
    case 'employer':
      return [1, 10];
    case 'item':
      return [1, 6];
    case 'missionType':
    case 'twist':
      return [1, 100];
    case 'hook':
    case 'development':
    case 'cliffhanger':
    case 'climax':
    case 'resolution':
      return [1, beatExpression(role).sides];
    default:
      return [role.startsWith('street-') ? 2 : 1, 10];
  }
}
function identity(role: OfficialRole, linked: boolean) {
  const suffix = Object.hasOwn(titles, role)
    ? titles[role as keyof typeof titles]
    : role;
  return {
    id: (linked ? 'linked.spm.' : 'spm.') + suffix,
    packId: linked ? 'spm.private.links' : 'spm.private',
  };
}
function compatible(role: OfficialRole, r: Resolution, linked = false) {
  const { id, packId } = identity(role, linked);
  const [count, sides] = signature(role);
  const { table, pack } = r;
  return (
    pack?.packId === packId &&
    pack.classification === 'official' &&
    pack.packVersion === 1 &&
    table.id === id &&
    table.version === 1 &&
    table.expression.count === count &&
    table.expression.sides === sides &&
    table.expression.modifier === 0
  );
}
export function matchesBeat(role: BeatType, r: Resolution) {
  return compatible(role, r);
}
const missing = (message: string) =>
  applicationFailure(
    createApplicationError(
      'VALIDATION_ERROR',
      message + ' Author the result or explicitly choose a different table.',
    ),
  );
export function availability(
  library: ContentLibrary,
  choice: TableChoice,
): ApplicationResult<LibraryTable> {
  if ('tableId' in choice) {
    if ('role' in choice)
      return missing('Choose either a procedural role or a specific table.');
    const chosen = library.get(choice.tableId);
    return chosen &&
      chosen.packId === choice.packId &&
      chosen.definition.id === choice.tableId &&
      validateTable(chosen.definition).ok
      ? applicationSuccess(chosen)
      : missing('Selected table unavailable.');
  }
  const { role, linked = false } = choice;
  const detail = Object.values(selectors)
    .flat()
    .some((x) => x === role);
  const selector = role === 'employer' || role === 'item';
  if (
    (!detail && !Object.hasOwn(titles, role)) ||
    (linked && !selector && !detail)
  )
    return missing('Unsupported table role.');
  const { id, packId } = identity(role, linked);
  const t = library.get(id);
  if (!t) return missing('Missing ' + id + ' in ' + packId + '.');
  const [count, sides] = signature(role);
  const def = t.definition;
  if (
    t.packId !== packId ||
    t.packVersion !== 1 ||
    t.classification !== 'official' ||
    def.id !== id ||
    def.version !== 1 ||
    def.expression.count !== count ||
    def.expression.sides !== sides ||
    def.expression.modifier !== 0 ||
    !validateTable(def).ok ||
    (role === 'hook' && def.entries.length !== 10) ||
    (!(linked && selector) && def.entries.some((e) => e.link))
  )
    return missing(
      'Incompatible ' +
        id +
        '. Expected revision 1 and ' +
        count +
        'd' +
        sides +
        '.',
    );
  if (selector) {
    if (
      def.entries.length !== 4 ||
      def.entries.some((e, i) => i > 0 && def.entries[i - 1]?.max !== e.min - 1)
    )
      return missing('Invalid category order or count for ' + id + '.');
    if (linked)
      for (const [i, target] of selectors[role].entries()) {
        const link = def.entries[i]?.link;
        if (
          link?.mode !== 'optional' ||
          link.tableId !== identity(target, true).id ||
          link.version !== 1
        )
          return missing('Incompatible link in ' + id + '.');
        const child = availability(library, { role: target, linked: true });
        if (!child.ok) return child;
      }
  }
  return applicationSuccess(t);
}
export function detailChoice(
  library: ContentLibrary,
  role: Selector,
  r: Resolution,
): ApplicationResult<LibraryTable> {
  const root = availability(library, { role });
  if (!root.ok) return root;
  if (!compatible(role, r) || !samePack(root.value, r.pack))
    return missing('Original category revision unavailable.');
  const index = root.value.definition.entries.findIndex(
    (e) =>
      e.id === r.entry.id && e.min === r.entry.min && e.max === r.entry.max,
  );
  const target = selectors[role][index];
  return target
    ? availability(library, { role: target })
    : missing('Invalid category entry.');
}
