import type { ContentPersistence } from '@application/tables/content-persistence.port';
import type { ApplicationResult } from '@application/shared/application-result';
import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';
import type { SoloDatabase } from '../persistence/database/solo-database';
import { toPersistenceError } from '../persistence/database/persistence-error';
import { TableLibrary } from './table-library';
export interface StoredContentPack {
  readonly id: string;
  readonly text: string;
}
export class PersistentContentPacks implements ContentPersistence {
  private tail: Promise<unknown> = Promise.resolve();
  constructor(
    private readonly database: SoloDatabase,
    private readonly library: TableLibrary,
  ) {}
  private queue<T>(
    work: () => Promise<ApplicationResult<T>>,
  ): Promise<ApplicationResult<T>> {
    const next = this.tail.then(work);
    this.tail = next.catch(() => undefined);
    return next;
  }
  private async load(): Promise<ApplicationResult<TableLibrary>> {
    const candidate = new TableLibrary();
    for (const row of await this.database.contentPacks.toArray()) {
      if (typeof row.text !== 'string' || typeof row.id !== 'string')
        return applicationFailure(
          createApplicationError(
            'PERSISTENCE_ERROR',
            'Invalid stored content pack.',
          ),
        );
      const result = candidate.importJson(row.text);
      if (
        !result.ok ||
        !candidate.search().some((t) => t.packId === row.id) ||
        JSON.parse(row.text).id !== row.id
      )
        return applicationFailure(
          createApplicationError(
            'PERSISTENCE_ERROR',
            'Invalid or conflicting stored content pack: ' + row.id,
          ),
        );
    }
    return applicationSuccess(candidate);
  }
  restore(): Promise<ApplicationResult<void>> {
    return this.queue(async () => {
      try {
        const loaded = await this.load();
        if (!loaded.ok) return loaded;
        this.library.replaceWith(loaded.value);
        return applicationSuccess(undefined);
      } catch (error) {
        return applicationFailure(toPersistenceError(error, 'content.restore'));
      }
    });
  }
  importJson(text: string): Promise<ApplicationResult<number>> {
    return this.queue(async () => {
      try {
        const result = await this.database.transaction(
          'rw',
          this.database.contentPacks,
          async () => {
            const loaded = await this.load();
            if (!loaded.ok) return loaded;
            const imported = loaded.value.importJson(text);
            if (!imported.ok) return imported;
            const id = loaded.value
              .search()
              .find((t) => t.packId === JSON.parse(text).id)?.packId;
            if (!id)
              return applicationFailure(
                createApplicationError(
                  'VALIDATION_ERROR',
                  'Missing pack identifier.',
                ),
              );
            await this.database.contentPacks.add({ id, text });
            return applicationSuccess({
              library: loaded.value,
              count: imported.value,
            });
          },
        );
        if (!result.ok) return result;
        this.library.replaceWith(result.value.library);
        return applicationSuccess(result.value.count);
      } catch (error) {
        return applicationFailure(toPersistenceError(error, 'content.import'));
      }
    });
  }
}
