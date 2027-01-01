import type { TableDefinition } from '@domain/tables/index';
import type { ApplicationResult } from '@application/shared/application-result';

export type ContentClassification = 'official' | 'custom' | 'homebrew';
export interface LibraryTable {
  readonly packTitle: string;
  readonly packVersion: number;
  readonly original: boolean;
  readonly packId: string;
  readonly classification: ContentClassification;
  readonly definition: TableDefinition;
}
export type TableListing = Omit<LibraryTable, 'definition'> & {
  readonly definition: Omit<TableDefinition, 'entries'>;
};
export interface ContentLibrary {
  subscribe(listener: () => void): () => void;
  catalog(): readonly TableListing[];
  importJson(text: string): ApplicationResult<number>;
  get(id: string): LibraryTable | undefined;
  search(query?: string, category?: string): readonly LibraryTable[];
  categories(): readonly string[];
}
