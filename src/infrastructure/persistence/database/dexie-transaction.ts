import type {
  TransactionPort,
  TransactionWork,
} from '@application/ports/transaction.port';

import type { ApplicationError } from '@application/shared/application-error';

import { applicationFailure } from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import type { SoloDatabase } from './solo-database';

import { toPersistenceError } from './persistence-error';

class TransactionRollback extends Error {
  constructor(readonly applicationError: ApplicationError) {
    super(applicationError.message);

    this.name = 'TransactionRollback';
  }
}

export class DexieTransaction implements TransactionPort {
  constructor(private readonly database: SoloDatabase) {}

  async run<T>(work: TransactionWork<T>): Promise<ApplicationResult<T>> {
    try {
      return await this.database.transaction(
        'rw',
        this.database.tables,
        async () => {
          const result = await work();

          if (!result.ok) {
            throw new TransactionRollback(result.error);
          }

          return result;
        },
      );
    } catch (error) {
      if (error instanceof TransactionRollback) {
        return applicationFailure(error.applicationError);
      }

      return applicationFailure(toPersistenceError(error, 'transaction.run'));
    }
  }
}
