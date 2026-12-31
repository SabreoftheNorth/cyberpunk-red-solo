import type { ApplicationResult } from '@application/shared/application-result';
export interface ContentPersistence {
  restore(): Promise<ApplicationResult<void>>;
  importJson(text: string): Promise<ApplicationResult<number>>;
}
