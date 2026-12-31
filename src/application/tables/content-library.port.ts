import type { TableDefinition } from '@domain/tables/index';
import type { ApplicationResult } from '@application/shared/application-result';

export type ContentClassification = 'official' | 'custom' | 'homebrew';
export interface LibraryTable {
  readonly packId: string;
  readonly classification: ContentClassification;
  readonly definition: TableDefinition;
}
export interface ContentLibrary {
  importJson(text: string): ApplicationResult<number>;
  get(id: string): LibraryTable | undefined;
  search(query?: string, category?: string): readonly LibraryTable[];
  categories(): readonly string[];
}
