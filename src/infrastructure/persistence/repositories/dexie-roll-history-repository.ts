import { interpretationOf } from '@application/gameplay/roll-history';
import { parseEntityId, parseTimestamp, parseCampaignId } from '@domain/shared';
import type { CampaignId } from '@domain/shared';
import { resolveDice } from '@domain/dice/index';
import { resolveDVCheck, resolveOpposedCheck } from '@domain/checks/index';
import { resolveClosedQuestion } from '@domain/oracle/index';
import type {
  ReviewChange,
  RollHistoryRepository,
  RollRecord,
  RollId,
} from '@application/gameplay/roll-history';
import {
  applicationSuccess,
  applicationFailure,
} from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';
import type { SoloDatabase } from '../database/solo-database';
import { toPersistenceError } from '../database/persistence-error';
import {
  canonical,
  validTableSnapshot,
  validOpenSnapshot,
} from '@domain/tables/snapshots';
export function validRollRecord(record: RollRecord): boolean {
  try {
    if (
      !parseEntityId(record.id, 'roll').ok ||
      !parseTimestamp(record.occurredAt).ok ||
      ![1, 2].includes(record.schemaVersion) ||
      ((record.disposition !== undefined || record.suggestion !== undefined) &&
        !['table', 'open', 'closed'].includes(record.kind)) ||
      (record.disposition !== undefined &&
        !['Kept', 'Passed'].includes(record.disposition)) ||
      (record.suggestion !== undefined &&
        (typeof record.suggestion !== 'string' ||
          record.suggestion.length > 10000)) ||
      (record.campaignId !== null && !parseCampaignId(record.campaignId).ok) ||
      (record.interpretation !== undefined &&
        (typeof record.interpretation !== 'string' ||
          record.interpretation.length > 10000))
    )
      return false;
    const r = record;
    if (r.kind === 'table')
      return validTableSnapshot(r.result, r.schemaVersion);
    if (r.kind === 'open') return validOpenSnapshot(r.result, r.schemaVersion);
    const resolved =
      r.kind === 'dice'
        ? resolveDice(r.result.expression, r.result.values, r.result.origin)
        : r.kind === 'dv'
          ? resolveDVCheck(r.result.check, r.result.check.dice, r.result.dv)
          : r.kind === 'opposed'
            ? resolveOpposedCheck(
                r.result.attacker,
                r.result.attacker.dice,
                r.result.defender,
                r.result.defender.dice,
              )
            : r.kind === 'closed'
              ? resolveClosedQuestion(r.result, r.result.roll, r.result.origin)
              : null;
    return (
      resolved !== null &&
      resolved.ok &&
      canonical(resolved.value) === canonical(r.result)
    );
  } catch {
    return false;
  }
}
const invalid = () =>
  applicationFailure(
    createApplicationError(
      'VALIDATION_ERROR',
      'Invalid roll record or interpretation.',
    ),
  );
const unavailable = () =>
  applicationFailure(
    createApplicationError(
      'CONFLICT',
      'Campaign or roll unavailable for editing.',
    ),
  );
export class DexieRollHistoryRepository implements RollHistoryRepository {
  constructor(private readonly database: SoloDatabase) {}
  private async writable(id: CampaignId | null) {
    if (id === null) return true;
    const campaign = await this.database.campaigns.get(id);
    return !!campaign && campaign.status !== 'archived';
  }
  async append(record: RollRecord) {
    try {
      const copy = structuredClone(record);
      if (!validRollRecord(copy)) return invalid();
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.rollHistory,
        async () => {
          // Lost acknowledgements can arrive after a note edit or archival.
          // A replay must never overwrite the stored record.
          const existing = await this.database.rollHistory.get(copy.id);
          if (existing) {
            if (!validRollRecord(existing)) return invalid();
            const {
              interpretation: _stored,
              disposition: _oldChoice,
              suggestion: _oldSuggestion,
              ...original
            } = existing;
            const {
              interpretation: _incoming,
              disposition: _newChoice,
              suggestion: _newSuggestion,
              ...retry
            } = copy;
            return canonical(original) === canonical(retry)
              ? applicationSuccess(undefined)
              : applicationFailure(
                  createApplicationError(
                    'CONFLICT',
                    'Roll ID already belongs to a different result.',
                  ),
                );
          }
          if (!(await this.writable(copy.campaignId))) return unavailable();
          await this.database.rollHistory.add(copy);
          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'rollHistory.append'),
      );
    }
  }
  async review(
    id: RollId,
    campaignId: CampaignId | null,
    change: ReviewChange,
  ) {
    const { field, value, expected } = change;
    if (
      field === 'disposition'
        ? ![null, 'Kept', 'Passed'].includes(value)
        : field !== 'suggestion' ||
          typeof value !== 'string' ||
          value.length > 10000
    )
      return invalid();
    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.rollHistory,
        async () => {
          const row = await this.database.rollHistory.get(id);
          if (
            !row ||
            row.campaignId !== campaignId ||
            !(await this.writable(campaignId))
          )
            return unavailable();
          if (
            !validRollRecord(row) ||
            !['table', 'closed', 'open'].includes(row.kind)
          )
            return invalid();
          const current = row[field] ?? (field === 'disposition' ? null : '');
          if (current === value) return applicationSuccess(undefined);
          if (current !== expected)
            return applicationFailure(
              createApplicationError(
                'CONFLICT',
                'This result changed elsewhere. Review the saved value before retrying.',
              ),
            );
          const next = { ...row };
          if (field === 'suggestion') next.suggestion = value;
          else if (value === null) delete next.disposition;
          else next.disposition = value;
          if (!validRollRecord(next)) return invalid();
          await this.database.rollHistory.put(next);
          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'rollHistory.review'),
      );
    }
  }
  async interpret(
    id: RollId,
    campaignId: CampaignId | null,
    text: string,
    expectedText = '',
  ) {
    if (typeof text !== 'string' || text.length > 10000) return invalid();
    try {
      return await this.database.transaction(
        'rw',
        this.database.campaigns,
        this.database.rollHistory,
        async () => {
          const record = await this.database.rollHistory.get(id);
          if (
            !record ||
            record.campaignId !== campaignId ||
            !(await this.writable(campaignId))
          )
            return unavailable();
          if (!validRollRecord(record)) return invalid();
          const current = interpretationOf(record);
          if (current === text) return applicationSuccess(undefined);
          if (current !== expectedText)
            return applicationFailure(
              createApplicationError(
                'CONFLICT',
                'The saved interpretation changed. Review the latest text before saving again.',
              ),
            );
          await this.database.rollHistory.put({
            ...record,
            interpretation: text,
          });
          return applicationSuccess(undefined);
        },
      );
    } catch (error) {
      return applicationFailure(
        toPersistenceError(error, 'rollHistory.interpret'),
      );
    }
  }
  async list(campaignId: CampaignId | null) {
    try {
      const records =
        campaignId === null
          ? await this.database.rollHistory
              .filter((record) => record.campaignId === null)
              .toArray()
          : await this.database.rollHistory
              .where('campaignId')
              .equals(campaignId)
              .toArray();
      if (!records.every(validRollRecord))
        return applicationFailure(
          createApplicationError(
            'PERSISTENCE_ERROR',
            'Invalid stored roll history.',
          ),
        );
      return applicationSuccess(
        records.sort(
          (a, b) =>
            b.occurredAt.localeCompare(a.occurredAt) ||
            b.id.localeCompare(a.id),
        ),
      );
    } catch (error) {
      return applicationFailure(toPersistenceError(error, 'rollHistory.list'));
    }
  }
}
