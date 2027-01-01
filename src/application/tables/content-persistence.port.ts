import type { ApplicationResult } from '@application/shared/application-result';
export interface ContentPersistence {
  readonly degraded?: boolean;
  installStarter(): Promise<ApplicationResult<number>>;
  restore(): Promise<ApplicationResult<void>>;
  importJson(text: string): Promise<ApplicationResult<number>>;
}
