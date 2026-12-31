import { parseEntityId, parseTimestamp, parseCampaignId } from '@domain/shared';
import type { CampaignId } from '@domain/shared';
import { resolveDice } from '@domain/dice/index';
import { resolveDVCheck, resolveOpposedCheck } from '@domain/checks/index';
import { resolveClosedQuestion } from '@domain/oracle/index';
import type {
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
function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value !== null && typeof value === 'object')
    return (
      '{' +
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => JSON.stringify(k) + ':' + canonical(v))
        .join(',') +
      '}'
    );
  return JSON.stringify(value) ?? 'undefined';
}
export function validRollRecord(record: RollRecord): boolean {
  try {
    if (
      !parseEntityId(record.id, 'roll').ok ||
      !parseTimestamp(record.occurredAt).ok ||
      record.schemaVersion !== 1 ||
      (record.campaignId !== null && !parseCampaignId(record.campaignId).ok) ||
      (record.interpretation !== undefined &&
        (typeof record.interpretation !== 'string' ||
          record.interpretation.length > 10000))
    )
      return false;
    const r = record;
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
  async interpret(id: RollId, campaignId: CampaignId | null, text: string) {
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
