import { isValidEntityId } from '@domain/shared';
import { validateMissionDraft } from '@domain/narrative/mission-builder';
import type {
  GenerationEvidence,
  MissionDraftId,
} from '@domain/narrative/mission-builder';
import { validateBeatChart } from '@domain/narrative/beat-charts';
import type { ChartOwner } from '@domain/narrative/beat-charts';
import type { RollId } from '../gameplay/roll-history';
import {
  createApplicationError,
  fromDomainError,
} from '../shared/application-error';
import type {
  ApplicationError,
  ApplicationErrorCode,
} from '../shared/application-error';
import {
  applicationSuccess,
  applicationFailure,
} from '../shared/application-result';
import type { ApplicationResult } from '../shared/application-result';
import type { Result } from '@domain/shared';
import type { PreparationDependencies, Scope, DraftKey } from './contracts';

// Stop a multi-repository operation on its first failure and return that
// failure inside TransactionPort.run so the entire unit rolls back.
class AbortOperation {
  constructor(readonly error: ApplicationError) {}
}
export function fail(
  message: string,
  code: ApplicationErrorCode = 'VALIDATION_ERROR',
): never {
  throw new AbortOperation(createApplicationError(code, message));
}
export function read<T>(result: ApplicationResult<T>): T {
  if (!result.ok) throw new AbortOperation(result.error);
  return result.value;
}
export function domain<T>(result: Result<T>): T {
  if (!result.ok) throw new AbortOperation(fromDomainError(result.error));
  return result.value;
}
export async function attempt<T>(
  work: () => T | Promise<T>,
): Promise<ApplicationResult<T>> {
  try {
    return applicationSuccess(await work());
  } catch (error) {
    return applicationFailure(
      error instanceof AbortOperation
        ? error.error
        : createApplicationError(
            'UNEXPECTED_ERROR',
            'Preparation operation failed. No result confirmed.',
          ),
    );
  }
}
export function atomic<T>(
  deps: PreparationDependencies,
  work: () => Promise<T>,
) {
  return attempt(async () =>
    read(await deps.transaction.run(() => attempt(work))),
  );
}
export async function checkScope(
  d: PreparationDependencies,
  scope: Scope,
  write = true,
) {
  if (scope === null) return;
  if (!isValidEntityId(scope)) fail('Invalid campaign.');
  const c = read(await d.campaigns.getById(scope));
  if (c.id !== scope) fail('Campaign unavailable.', 'NOT_FOUND');
  if (write && c.status === 'archived')
    fail('Archived campaigns are read-only.', 'CONFLICT');
}
export async function draftRow(
  d: PreparationDependencies,
  scope: Scope,
  id: MissionDraftId,
) {
  const row = read(await d.preparationStore.draft(scope, id));
  domain(validateMissionDraft(row.draft));
  if (row.draft.campaignId !== scope || row.draft.id !== id)
    fail('Draft unavailable.', 'NOT_FOUND');
  return row;
}
export function expectRevision(actual: number, expected: number) {
  if (actual !== expected)
    fail('Revision conflict. Reload and review before retrying.', 'CONFLICT');
}
export async function writableDraft(d: PreparationDependencies, key: DraftKey) {
  await checkScope(d, key.campaignId);
  const row = await draftRow(d, key.campaignId, key.id);
  if (row.receipt) fail('Draft already accepted.', 'CONFLICT');
  expectRevision(row.draft.revision, key.revision);
  return row;
}
export async function chartRow(
  d: PreparationDependencies,
  scope: Scope,
  owner: ChartOwner,
) {
  const chart = read(await d.preparationStore.chart(scope, owner));
  if (chart) {
    domain(validateBeatChart(chart));
    if (
      chart.campaignId !== scope ||
      chart.owner.kind !== owner.kind ||
      chart.owner.id !== owner.id
    )
      fail('Chart owner mismatch.', 'CONFLICT');
  }
  return chart;
}
export async function evidence(
  d: PreparationDependencies,
  scope: Scope,
  ids: readonly RollId[],
): Promise<GenerationEvidence[]> {
  const history = read(await d.gameplay.list(scope));
  const byId = new Map(history.map((r) => [r.id, r]));
  return ids.map((id) => {
    const r = byId.get(id);
    if (!r || r.campaignId !== scope)
      fail('Source roll unavailable in this scope.', 'NOT_FOUND');
    if (r.kind !== 'table' && r.kind !== 'open' && r.kind !== 'closed')
      fail('Use a table or Oracle result.');
    return r;
  });
}
