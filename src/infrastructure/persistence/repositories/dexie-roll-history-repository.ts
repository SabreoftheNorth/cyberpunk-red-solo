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
  MAX_TABLE_DEPTH,
  selectEntry,
  resolveTable,
} from '@domain/tables/index';
import type {
  Step,
  Resolution,
  PackSnapshot,
} from '@application/tables/resolution';
import type { OpenQuestionResult } from '@application/oracle/open-question-service';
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
// Validate a snapshot without depending on the currently imported library.
function validStep(r: Step): boolean {
  const { count, sides, modifier } = r.table.expression;
  const min = count + modifier;
  const max = count * sides + modifier;
  const entries = [r.entry];
  const filler = (lo: number, hi: number, id: string) => ({
    id,
    min: lo,
    max: hi,
    text: 'Validation placeholder',
  });
  if (r.entry.min > min)
    entries.push(
      filler(
        min,
        r.entry.min - 1,
        r.entry.id === 'validation-low'
          ? 'validation-low-alt'
          : 'validation-low',
      ),
    );
  if (r.entry.max < max)
    entries.push(
      filler(
        r.entry.max + 1,
        max,
        r.entry.id === 'validation-high'
          ? 'validation-high-alt'
          : 'validation-high',
      ),
    );
  const resolved =
    r.roll === null
      ? selectEntry({ ...r.table, entries }, r.entry.id)
      : resolveTable({ ...r.table, entries }, r.roll);
  return resolved.ok && canonical(resolved.value) === canonical(r);
}
function validPack(p: PackSnapshot) {
  return (
    !!p &&
    typeof p.packId === 'string' &&
    /^[a-z0-9][a-z0-9._-]{0,127}$/.test(p.packId) &&
    typeof p.packTitle === 'string' &&
    !!p.packTitle.trim() &&
    p.packTitle.length <= 200 &&
    Number.isSafeInteger(p.packVersion) &&
    p.packVersion > 0 &&
    ['official', 'custom', 'homebrew'].includes(p.classification)
  );
}
function validTableSnapshot(r: Resolution, version: number) {
  const { pack, steps, skipped, ...root } = r;
  if (version === 1)
    return (
      !('pack' in r || 'steps' in r || 'skipped' in r) &&
      !!root.roll &&
      !root.entry.link &&
      validStep(root)
    );
  if (!pack || !validPack(pack) || !validStep(root)) return false;
  if (
    steps !== undefined &&
    (!Array.isArray(steps) || !steps.length || steps.length >= MAX_TABLE_DEPTH)
  )
    return false;
  const seen = new Set([root.table.id]);
  let link = root.entry.link;
  let last = root;
  for (const step of steps ?? []) {
    if (
      !link ||
      step.table.id !== link.tableId ||
      step.table.version !== link.version ||
      seen.has(step.table.id) ||
      !validStep(step)
    )
      return false;
    seen.add(step.table.id);
    link = step.entry.link;
    last = step;
  }
  // Even a pending target must fit the graph. Automatic required rolls
  // are recorded together and cannot terminate in a waiting state.
  if (
    link &&
    (seen.size >= MAX_TABLE_DEPTH ||
      seen.has(link.tableId) ||
      (link.mode === 'required' && last.roll?.origin === 'automatic'))
  )
    return false;
  return (
    skipped === undefined ||
    (skipped === true && !!link && link.mode !== 'required')
  );
}
function validOpenSnapshot(r: OpenQuestionResult, version: number): boolean {
  return (
    typeof r.question === 'string' &&
    r.question.trim() === r.question &&
    r.question.length > 0 &&
    r.question.length <= 10000 &&
    typeof r.interpretation === 'string' &&
    r.interpretation.length <= 10000 &&
    Array.isArray(r.prompts) &&
    r.prompts.length >= 1 &&
    r.prompts.length <= 100 &&
    r.prompts.every(
      (p) =>
        /^[a-z0-9][a-z0-9._-]{0,127}$/.test(p.packId) &&
        typeof p.packId === 'string' &&
        ['official', 'custom', 'homebrew'].includes(p.classification) &&
        Array.isArray(p.attempts) &&
        p.attempts.length >= 1 &&
        p.attempts.length <= 100 &&
        p.attempts.every(
          (a: Resolution) =>
            !!a.roll &&
            validTableSnapshot(a, version) &&
            (version === 1 ||
              (a.pack?.packId === p.packId &&
                a.pack?.classification === p.classification &&
                canonical(a.pack) === canonical(p.attempts[0].pack))) &&
            canonical(a.table) === canonical(p.attempts[0]?.table),
        ),
    )
  );
}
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
