import { starterPack } from '@content/street-signals';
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
  private staged?: TableLibrary;
  private excluded: StoredContentPack[] = [];
  recoveryMessage = '';
  degraded = false;

  continueValidated() {
    if (!this.staged) return false;
    this.library.replaceWith(this.staged);
    delete this.staged;
    this.degraded = true;
    return true;
  }

  exportExcluded() {
    return JSON.stringify(
      this.excluded,
      (_, v) => (typeof v === 'bigint' ? String(v) : v),
      2,
    );
  }

  private async load(stage = false): Promise<ApplicationResult<TableLibrary>> {
    const rows = await this.database.contentPacks.toArray();
    const issues = new Map<StoredContentPack, string>();
    const packOwners = new Map<string, StoredContentPack>();
    const owners = new Map<string, StoredContentPack>();
    for (const row of rows) {
      if (typeof row.text !== 'string' || typeof row.id !== 'string') {
        issues.set(row, 'invalid storage fields');
        continue;
      }
      const single = new TableLibrary();
      if (!single.importJson(row.text).ok) {
        issues.set(row, 'invalid JSON or pack definition');
        continue;
      }
      const tables = single.catalog();
      const claimed = tables[0]?.packId;
      if (claimed) {
        const owner = packOwners.get(claimed);
        if (owner) {
          issues.set(owner, 'conflicting pack ID');
          issues.set(row, 'conflicting pack ID');
        } else packOwners.set(claimed, row);
      }
      if (claimed !== row.id)
        issues.set(row, 'pack ID differs from storage key');
      for (const t of tables) {
        const other = owners.get(t.definition.id);
        if (other) {
          issues.set(other, 'conflicting table ID');
          issues.set(row, 'conflicting table ID');
        } else owners.set(t.definition.id, row);
      }
    }
    const candidate = new TableLibrary();
    for (const row of rows) {
      if (!issues.has(row)) {
        const result = candidate.importJson(row.text);
        if (!result.ok) return result;
      }
    }
    if (issues.size) {
      const message = Array.from(
        issues,
        ([row, reason]) => String(row.id) + ' (' + reason + ')',
      ).join(', ');
      if (stage) {
        this.staged = candidate;
        this.excluded = [...issues.keys()];
        this.recoveryMessage = message;
      }
      return applicationFailure(
        createApplicationError(
          'PERSISTENCE_ERROR',
          'Unavailable packs: ' + message,
        ),
      );
    }
    return applicationSuccess(candidate);
  }
  restore(): Promise<ApplicationResult<void>> {
    return this.queue(async () => {
      try {
        delete this.staged;
        this.excluded = [];
        this.recoveryMessage = '';
        const loaded = await this.load(true);
        if (!loaded.ok) return loaded;
        this.library.replaceWith(loaded.value);
        this.degraded = false;
        return applicationSuccess(undefined);
      } catch (error) {
        return applicationFailure(toPersistenceError(error, 'content.restore'));
      }
    });
  }
  installStarter() {
    return this.importJson(JSON.stringify(starterPack));
  }
  importJson(text: string): Promise<ApplicationResult<number>> {
    return this.queue(async () => {
      try {
        if (this.degraded || this.staged)
          return applicationFailure(
            createApplicationError(
              'CONFLICT',
              'Imports suspended while packs are unavailable.',
            ),
          );
        const result = await this.database.transaction(
          'rw',
          this.database.contentPacks,
          async () => {
            const loaded = await this.load();
            if (!loaded.ok) return loaded;
            const imported = loaded.value.importJson(text);
            if (!imported.ok) return imported;
            const id: string = JSON.parse(text).id;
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
