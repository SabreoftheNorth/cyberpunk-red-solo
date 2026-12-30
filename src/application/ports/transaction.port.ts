import type { ApplicationResult } from '@application/shared/application-result';

export type TransactionWork<T> = () => Promise<ApplicationResult<T>>;

export interface TransactionPort {
  /**
   * Executes persistence work atomically.
   *
   * Successful results commit the transaction.
   * Failed results roll back the transaction.
   * Thrown exceptions also roll back.
   *
   * Work must use repositories participating
   * in the same transaction.
   */
  run<T>(work: TransactionWork<T>): Promise<ApplicationResult<T>>;
}
