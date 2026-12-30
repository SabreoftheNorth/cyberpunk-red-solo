import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';

import type { ApplicationResult } from '@application/shared/application-result';

import type { SoloDatabase } from './solo-database';

import { toPersistenceError } from './persistence-error';

export interface DatabaseStatus {
  readonly name: string;
  readonly version: number;
  readonly open: boolean;
}

export async function openDatabase(
  database: SoloDatabase,
): Promise<ApplicationResult<DatabaseStatus>> {
  try {
    await database.open();

    return applicationSuccess({
      name: database.name,
      version: database.verno,
      open: database.isOpen(),
    });
  } catch (error) {
    return applicationFailure(toPersistenceError(error, 'database.open'));
  }
}

export function closeDatabase(database: SoloDatabase): void {
  database.close();
}

export function getDatabaseStatus(database: SoloDatabase): DatabaseStatus {
  return {
    name: database.name,
    version: database.verno,
    open: database.isOpen(),
  };
}
