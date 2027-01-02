import type {
  PreparationRepository,
  DraftRecord,
  MissionPreparation,
} from '@application/preparation';
import type { BeatChart } from '@domain/narrative/beat-charts';
import {
  applicationSuccess as success,
  applicationFailure,
} from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';
import type { TransactionPort } from '@application/ports/transaction.port';

const conflict = () =>
  applicationFailure(
    createApplicationError('CONFLICT', 'Preparation store conflict.'),
  );
// Coordinate a test-only memory store with the existing fake IndexedDB transaction.
export function preparationStore(existing: TransactionPort) {
  let rows = {
    drafts: new Map<string, DraftRecord>(),
    preparations: new Map<string, MissionPreparation>(),
    charts: new Map<string, BeatChart>(),
  };
  const transaction: TransactionPort = {
    async run(work) {
      const before = structuredClone(rows);
      try {
        const r = await existing.run(work);
        if (!r.ok) rows = before;
        return r;
      } catch (e) {
        rows = before;
        throw e;
      }
    },
  };
  const preparationStore: PreparationRepository = {
    async list(scope) {
      return success(
        structuredClone(
          [...rows.drafts.values()].filter((r) => r.draft.campaignId === scope),
        ),
      );
    },
    async draft(scope, id) {
      const row = rows.drafts.get(id);
      return row && row.draft.campaignId === scope
        ? success(structuredClone(row))
        : applicationFailure(
            createApplicationError('NOT_FOUND', 'Missing draft.'),
          );
    },
    async preparation(scope, id) {
      const row = rows.preparations.get(id);
      return success(row?.campaignId === scope ? structuredClone(row) : null);
    },
    async chart(scope, owner) {
      return success(
        structuredClone(
          [...rows.charts.values()].find(
            (c) =>
              c.campaignId === scope &&
              c.owner.id === owner.id &&
              c.owner.kind === owner.kind,
          ) ?? null,
        ),
      );
    },
    async saveDraft(row, expected) {
      if ((rows.drafts.get(row.draft.id)?.draft.revision ?? null) !== expected)
        return conflict();
      rows.drafts.set(row.draft.id, structuredClone(row));
      return success(undefined);
    },
    async savePreparation(row, expected) {
      if ((rows.preparations.get(row.missionId)?.revision ?? null) !== expected)
        return conflict();
      rows.preparations.set(row.missionId, structuredClone(row));
      return success(undefined);
    },
    async saveChart(row, expected) {
      if (
        (rows.charts.get(row.id)?.revision ?? null) !== expected ||
        [...rows.charts.values()].some(
          (c) =>
            c.id !== row.id &&
            c.owner.id === row.owner.id &&
            c.owner.kind === row.owner.kind,
        )
      )
        return conflict();
      rows.charts.set(row.id, structuredClone(row));
      return success(undefined);
    },
  };
  return { preparationStore, transaction };
}
