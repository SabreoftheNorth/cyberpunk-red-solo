import { starterPack } from '@content/street-signals';
import { tablePackSchema } from '@content/schemas/table-pack.schema';
import type {
  ContentLibrary,
  LibraryTable,
  TableListing,
} from '@application/tables/content-library.port';
import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';
import type { ApplicationResult } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

export class TableLibrary implements ContentLibrary {
  private listings: readonly TableListing[] = [];
  private listeners = new Set<() => void>();
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  catalog = () => this.listings;
  private publish() {
    this.listings = Object.freeze(
      [...this.tables.values()].map(({ definition, ...pack }) => {
        const { id, version, title, category, source, expression } = definition;
        return Object.freeze({
          ...pack,
          definition: Object.freeze({
            id,
            version,
            title,
            category,
            source,
            expression: Object.freeze({ ...expression }),
          }),
        });
      }),
    );
    for (const listener of this.listeners) listener();
  }
  private readonly tables = new Map<string, LibraryTable>();
  private readonly packs = new Set<string>();
  importJson(text: string): ApplicationResult<number> {
    const invalid = (message: string) =>
      applicationFailure(createApplicationError('VALIDATION_ERROR', message));
    if (text.length > 10000000)
      return invalid('Content pack exceeds size limit.');
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      return invalid('Invalid JSON.');
    }
    const parsed = tablePackSchema.safeParse(raw);
    if (!parsed.success)
      return invalid(
        parsed.error.issues[0]?.message ?? 'Invalid content pack.',
      );
    const pack = parsed.data;
    const ids = new Set<string>();
    if (this.packs.has(pack.id))
      return invalid('Pack identifier already registered.');
    for (const definition of pack.tables) {
      if (ids.has(definition.id) || this.tables.has(definition.id))
        return invalid('Duplicate table identifier: ' + definition.id);
      ids.add(definition.id);
    }
    const original =
      pack.id === starterPack.id &&
      JSON.stringify(pack) ===
        JSON.stringify(tablePackSchema.parse(starterPack));
    for (const definition of pack.tables)
      this.tables.set(definition.id, {
        packId: pack.id,
        packTitle: pack.title,
        packVersion: pack.version,
        original,
        classification: pack.classification,
        definition,
      });
    this.packs.add(pack.id);
    this.publish();
    return applicationSuccess(pack.tables.length);
  }
  replaceWith(other: TableLibrary): void {
    this.tables.clear();
    this.packs.clear();
    for (const [id, table] of other.tables)
      this.tables.set(id, structuredClone(table));
    for (const id of other.packs) this.packs.add(id);
    this.publish();
  }
  get(id: string): LibraryTable | undefined {
    const table = this.tables.get(id);
    return table ? structuredClone(table) : undefined;
  }
  search(query = '', category?: string): readonly LibraryTable[] {
    const term = query.trim().toLowerCase();
    return [...this.tables.values()]
      .filter(
        ({ definition: t }) =>
          (category === undefined || t.category === category) &&
          [t.id, t.title, t.category, t.source].some((value) =>
            value.toLowerCase().includes(term),
          ),
      )
      .sort(
        (a, b) =>
          a.definition.title.localeCompare(b.definition.title) ||
          a.definition.id.localeCompare(b.definition.id),
      )
      .map((t) => structuredClone(t));
  }
  categories(): readonly string[] {
    return [
      ...new Set([...this.tables.values()].map((t) => t.definition.category)),
    ].sort();
  }
}
