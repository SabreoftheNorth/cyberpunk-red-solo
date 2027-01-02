import type {
  DraftRecord,
  MissionPreparation,
  PreparationRepository,
  Scope,
} from '@application/preparation';
import type { ApplicationResult } from '@application/shared/application-result';
import {
  applicationFailure,
  applicationSuccess,
} from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';
import type { ApplicationErrorCode } from '@application/shared/application-error';
import type { MissionDraftId } from '@domain/narrative/mission-builder';
import type { BeatChart, ChartOwner } from '@domain/narrative/beat-charts';
import type { MissionId } from '@domain/narrative/missions';
import type { CampaignId, EntityMetadata } from '@domain/shared';
import { canonical } from '@domain/tables/snapshots';
import type { SoloDatabase } from '../database/solo-database';
import { toPersistenceError } from '../database/persistence-error';
import { campaignSchema } from '../schemas/campaign.schema';
import {
  scopeKey,
  validChart,
  validDraft,
  validPreparation,
} from '../schemas/preparation.schema';
import type { StoredDraft } from '../schemas/preparation.schema';

function failure(code: ApplicationErrorCode, message: string) {
  return applicationFailure(createApplicationError(code, message));
}
const conflict = () =>
  failure('CONFLICT', 'Preparation changed. Reload before saving.');
const damaged = () =>
  failure(
    'PERSISTENCE_ERROR',
    'Invalid stored preparation. The record has been preserved.',
  );
const invalid = () =>
  failure('VALIDATION_ERROR', 'Invalid preparation or owner.');
const missing = () => failure('NOT_FOUND', 'Draft unavailable in this scope.');

function next(
  previous: EntityMetadata<string> | undefined,
  incoming: EntityMetadata<string>,
  expected: number | null,
) {
  return (
    (previous?.revision ?? null) === expected &&
    incoming.revision === (expected ?? 0) + 1 &&
    (previous
      ? previous.createdAt === incoming.createdAt &&
        previous.updatedAt <= incoming.updatedAt
      : incoming.createdAt === incoming.updatedAt)
  );
}

function unpack({
  draft,
  receipt,
  preparationRevision,
}: StoredDraft): DraftRecord {
  return { draft, receipt, preparationRevision };
}
async function guarded<T>(
  operation: string,
  work: () => Promise<ApplicationResult<T>>,
): Promise<ApplicationResult<T>> {
  try {
    return await work();
  } catch (e) {
    return applicationFailure(
      toPersistenceError(e, 'preparation.' + operation),
    );
  }
}

export class DexiePreparationRepository implements PreparationRepository {
  constructor(private readonly db: SoloDatabase) {}

  draft(scope: Scope, id: MissionDraftId) {
    return guarded('draft', async () => {
      const row = await this.db.missionDrafts.get(id);
      if (!row) return missing();
      if (!validDraft(row)) return damaged();
      return row.draft.campaignId === scope
        ? applicationSuccess(unpack(row))
        : missing();
    });
  }

  list(scope: Scope) {
    return guarded('list', async () => {
      const rows = await this.db.missionDrafts
        .where('scopeKey')
        .equals(scopeKey(scope))
        .toArray();
      if (rows.some((r) => !validDraft(r) || r.draft.campaignId !== scope))
        return damaged();
      return applicationSuccess(rows.map(unpack));
    });
  }

  preparation(scope: CampaignId, id: MissionId) {
    return guarded('preparation', async () => {
      const row = await this.db.missionPreparations
        .where('missionId')
        .equals(id)
        .first();
      if (row && !validPreparation(row)) return damaged();
      return applicationSuccess(row?.campaignId === scope ? row : null);
    });
  }

  chart(scope: Scope, owner: ChartOwner) {
    return guarded('chart', async () => {
      const row = await this.db.beatCharts
        .where('[owner.kind+owner.id]')
        .equals([owner.kind, owner.id])
        .first();
      if (row && !validChart(row)) return damaged();
      return applicationSuccess(row?.campaignId === scope ? row : null);
    });
  }

  // Join an outer command transaction, or isolate the check and write for direct callers.
  private write(scope: Scope, work: () => Promise<ApplicationResult<void>>) {
    const db = this.db;
    return guarded('save', () =>
      db.transaction(
        'rw',
        [
          db.campaigns,
          db.missions,
          db.chapters,
          db.scenes,
          db.missionDrafts,
          db.missionPreparations,
          db.beatCharts,
        ],
        async () => {
          if (scope !== null) {
            const parent = await db.campaigns.get(scope);
            if (!parent) return failure('NOT_FOUND', 'Campaign unavailable.');
            if (!campaignSchema.safeParse(parent).success) return damaged();
            if (parent.status === 'archived')
              return failure('CONFLICT', 'Archived campaigns are read-only.');
          }
          return work();
        },
      ),
    );
  }

  saveDraft(input: DraftRecord, expected: number | null) {
    const row: StoredDraft = {
      ...structuredClone(input),
      scopeKey: scopeKey(input.draft.campaignId),
    };
    const { draft, receipt } = row;
    const scope = draft.campaignId;
    return this.write(scope, async () => {
      if (!validDraft(row)) return invalid();
      const table = this.db.missionDrafts;
      const old = await table.get(draft.id);
      if (old && !validDraft(old)) return damaged();
      if (
        !next(old?.draft, draft, expected) ||
        old?.receipt ||
        (old &&
          (old.draft.campaignId !== scope ||
            old.preparationRevision !== row.preparationRevision ||
            canonical(old.draft.target) !== canonical(draft.target)))
      )
        return conflict();
      if (
        draft.details.chapterId &&
        (await this.db.chapters.get(draft.details.chapterId))?.campaignId !==
          scope
      )
        return invalid();
      const missionId = receipt?.missionId ?? draft.target?.missionId;
      if (
        missionId &&
        (await this.db.missions.get(missionId))?.campaignId !== scope
      )
        return invalid();
      if (old) await table.put(row);
      else await table.add(row);
      return applicationSuccess(undefined);
    });
  }

  savePreparation(input: MissionPreparation, expected: number | null) {
    const row = structuredClone(input);
    return this.write(row.campaignId, async () => {
      if (!validPreparation(row)) return invalid();
      const table = this.db.missionPreparations;
      const old = await table.get(row.id);
      if (old && !validPreparation(old)) return damaged();
      if (
        !next(old, row, expected) ||
        (old &&
          (old.campaignId !== row.campaignId ||
            old.missionId !== row.missionId))
      )
        return conflict();
      if (
        (await this.db.missions.get(row.missionId))?.campaignId !==
        row.campaignId
      )
        return invalid();
      if (old) await table.put(row);
      else await table.add(row);
      return applicationSuccess(undefined);
    });
  }

  saveChart(input: BeatChart, expected: number | null) {
    const row = structuredClone(input);
    const { campaignId, owner } = row;
    return this.write(campaignId, async () => {
      if (!validChart(row)) return invalid();
      const table = this.db.beatCharts;
      const old = await table.get(row.id);
      if (old && !validChart(old)) return damaged();
      if (!next(old, row, expected) || (old && old.campaignId !== campaignId))
        return conflict();
      if (old && (old.owner.kind !== owner.kind || old.owner.id !== owner.id)) {
        if (old.owner.kind !== 'draft' || owner.kind !== 'mission')
          return conflict();
        const source = await this.draft(campaignId, old.owner.id);
        if (!source.ok) return source;
        if (
          source.value.receipt ||
          (source.value.draft.target &&
            source.value.draft.target.missionId !== owner.id)
        )
          return conflict();
      }
      if (owner.kind === 'draft') {
        const target = await this.draft(campaignId, owner.id);
        if (!target.ok) return target;
        if (target.value.receipt) return conflict();
      } else if (
        (await this.db.missions.get(owner.id))?.campaignId !== campaignId
      )
        return invalid();
      for (const id of new Set(row.beats.flatMap((b) => b.sceneIds))) {
        if ((await this.db.scenes.get(id))?.campaignId !== campaignId)
          return invalid();
      }
      if (old) await table.put(row);
      else await table.add(row);
      return applicationSuccess(undefined);
    });
  }
}
