import { Orbit, Dices } from 'lucide-react';
import { Button } from '@presentation/components/ui';
import { useBuilder } from './session';
import { ORACLE_PROBABILITIES } from '@domain/oracle/index';
import type {
  MissionDraft,
  SuggestionField,
} from '@domain/narrative/mission-builder';
import type { RollRecord } from '@application/gameplay/roll-history';
import type {
  GenerationRequest,
  OfficialRole,
  TableChoice,
} from '@application/preparation';
import { detailChoice } from '@application/preparation/content';
import { pendingLink } from '@application/tables/resolution';
import { useCatalog, notation, origin } from '../gameplay/table-catalog';
import { topic, outcome } from '../gameplay/history-display';
import { fields, unwrap } from './session';
import type { State, Update } from './session';

export function Evidence({ r }: { r: RollRecord }) {
  const attempts =
    r.kind === 'table'
      ? [r.result]
      : r.kind === 'open'
        ? r.result.prompts.flatMap((p) => p.attempts)
        : [];
  return (
    <details>
      <summary>{topic(r)} · Evidence</summary>
      {attempts.map((a, i) => (
        <div key={i}>
          {a.pack && (
            <p>
              {a.pack.packTitle} · {a.pack.packId} v{a.pack.packVersion} ·{' '}
              {a.pack.classification}
            </p>
          )}
          {[a, ...(a.steps ?? [])].map((step) => (
            <p key={step.table.id}>
              {step.table.title} v{step.table.version} · {step.table.source} ·{' '}
              {step.roll
                ? step.roll.origin +
                  ' ' +
                  notation(step.table.expression) +
                  ' → ' +
                  step.roll.total
                : 'Player-selected'}{' '}
              · {step.entry.text}
            </p>
          ))}
        </div>
      ))}
      {r.kind === 'closed' && (
        <p>
          {r.result.probability} · {r.result.origin} 1d100 → {r.result.roll} ·{' '}
          {outcome(r)}
        </p>
      )}
      <p>
        {new Date(r.occurredAt).toLocaleString()} {r.disposition}{' '}
        {r.interpretation}
      </p>
    </details>
  );
}
const roles = {
  employer: 'Employer',
  item: 'Mission item',
  missionType: 'Mission type',
  twist: 'Plot twist',
  custom: 'Choose a table',
  open: 'Open Question',
  closed: 'Closed Question',
};
export function Generator({
  draft,
  s,
  set,
  run,
  useResult,
}: {
  draft: MissionDraft;
  s: State;
  set: Update;
  run: (f: () => Promise<void>) => void;
  useResult: () => void;
}) {
  const { preparationServices: service, tableLibrary, gameplay } = useBuilder();
  const catalog = useCatalog();
  const { source, result: r, mode, detail } = s;
  const closed = source === 'closed',
    open = source === 'open',
    custom = open || source === 'custom';
  const table = catalog.find((t) => t.definition.id === s.table);
  const choice: TableChoice = custom
    ? { packId: table?.packId ?? '', tableId: s.table }
    : { role: source as OfficialRole };
  const available =
    closed || (custom && !table) ? null : service.availability(choice);
  const previous = r?.kind === 'table' ? r : null;
  const link = previous && pendingLink(previous.result);
  const flat =
    previous && !s.parent && (source === 'employer' || source === 'item')
      ? detailChoice(tableLibrary, source, previous.result)
      : null;
  const child = link
    ? tableLibrary.get(link.tableId)
    : flat?.ok
      ? flat.value
      : null;
  const selected = detail ? child : available?.ok ? available.value : null;
  const def = selected?.definition;
  const direct = mode === 'Choose entry' && !open && !closed;
  const manual = mode === 'Manual';
  const reset = { entry: '', values: '', detail: false };
  const clear = {
    ...reset,
    result: null,
    parent: null,
    text: '',
    modifying: false,
  };
  function generate() {
    run(async () => {
      let op = s.pending;
      if (!op) {
        const dice = manual
          ? {
              mode: 'manual' as const,
              values: s.values
                .trim()
                .split(/[ ,]+/)
                .map((v) => (/^\d+$/.test(v) ? Number(v) : NaN)),
            }
          : { mode: 'automatic' as const };
        const input = direct
          ? { mode: 'selected' as const, entryId: s.entry }
          : dice;
        let request: GenerationRequest;
        if (detail && previous)
          request = link
            ? { type: 'follow', previous: previous.id, input }
            : {
                type: 'detail',
                previous: previous.id,
                role: source === 'item' ? 'item' : 'employer',
                input,
              };
        else if (closed)
          request = {
            type: 'closed',
            question: { question: s.question, probability: s.probability },
            dice,
          };
        else if (open)
          request =
            r?.kind === 'open' && r.result.question === s.question.trim()
              ? { type: 'reroll', previous: r.id, index: 0, dice }
              : {
                  type: 'open',
                  question: s.question,
                  prompts: [{ choice, dice }],
                };
        else request = { type: 'lookup', choice, input };
        op = unwrap(await service.generate(draft.campaignId, request));
        set({ pending: op, values: '' });
      }
      const record = unwrap(await op.save());
      set({
        ...reset,
        pending: null,
        result: record,
        parent: detail && !link ? previous : null,
        text: outcome(record),
        modifying: false,
      });
    });
  }
  function review(kind: 'Kept' | 'Passed' | 'modify') {
    if (!r) return;
    run(async () => {
      if (kind === 'modify') {
        if (!s.text.trim()) throw Error('Enter a suggestion first.');
        unwrap(
          await gameplay.review(r.id, draft.campaignId, {
            field: 'suggestion',
            value: s.text,
            expected: r.suggestion ?? '',
          }),
        );
        set({ result: { ...r, suggestion: s.text }, modifying: false });
      } else {
        unwrap(
          await gameplay.review(r.id, draft.campaignId, {
            field: 'disposition',
            value: kind,
            expected: r.disposition ?? null,
          }),
        );
        set({ result: { ...r, disposition: kind } });
      }
    });
  }
  return (
    <section className="mb-pane mb-generator">
      <div className="mb-head">
        <Orbit size={19} /> Inspiration{' '}
        <span> {closed || open ? 'Oracle' : 'Random Tables'}</span>
      </div>
      <div className="mb-body">
        <fieldset disabled={!!s.pending || s.modifying}>
          <div className="mb-pair">
            <label>
              Source
              <select
                className="ui-control"
                value={source}
                onChange={(e) => {
                  const v = e.target.value;
                  set({
                    ...clear,
                    source: v,
                    mode: 'Automatic',
                    table: '',
                    field:
                      v === 'item'
                        ? 'focus'
                        : v === 'custom' || v === 'open' || v === 'closed'
                          ? s.field
                          : (v as SuggestionField),
                  });
                }}
              >
                {Object.entries(roles).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Use for
              <select
                className="ui-control"
                value={s.field}
                onChange={(e) =>
                  set({ field: e.target.value as SuggestionField })
                }
              >
                {Object.entries(fields).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {custom && (
            <label>
              Table
              <select
                className="ui-control"
                value={s.table}
                onChange={(e) => set({ ...clear, table: e.target.value })}
              >
                <option value="">Choose from library</option>
                {catalog.map((t) => (
                  <option key={t.definition.id} value={t.definition.id}>
                    {t.definition.title} · {t.packTitle}
                  </option>
                ))}
              </select>
            </label>
          )}
          {(open || closed) && (
            <label>
              Question
              <input
                className="ui-control"
                value={s.question}
                onChange={(e) => set({ ...clear, question: e.target.value })}
              />
            </label>
          )}
          {closed && (
            <label>
              Probability
              <select
                className="ui-control"
                value={s.probability}
                onChange={(e) =>
                  set({
                    ...clear,
                    probability: e.target.value as State['probability'],
                  })
                }
              >
                {ORACLE_PROBABILITIES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
          )}
          {available && !available.ok && (
            <p>
              {available.error.message} <a href="#/tables">Random Tables ↗</a>
            </p>
          )}
          {custom && !catalog.length && (
            <p>
              No tables installed. Try a Closed Question or write your brief.
            </p>
          )}
          {(def || closed) && (
            <>
              <p>
                {selected
                  ? selected.definition.title +
                    ' · ' +
                    notation(selected.definition.expression) +
                    ' · ' +
                    origin(selected)
                  : 'Closed Question · 1d100'}
              </p>
              <div className="mb-line">
                {[
                  'Automatic',
                  'Manual',
                  ...(open || closed ? [] : ['Choose entry']),
                ].map((m) => (
                  <Button
                    size="sm"
                    key={m}
                    aria-pressed={mode === m}
                    onClick={() => set({ mode: m, entry: '', values: '' })}
                  >
                    {m}
                  </Button>
                ))}
              </div>
              <div className="mb-draw">
                {manual && (
                  <label>
                    Dice readings
                    <input
                      className="ui-control"
                      inputMode="text"
                      placeholder="One value per die, separated by spaces"
                      value={s.values}
                      onChange={(e) => set({ values: e.target.value })}
                    />
                  </label>
                )}
                {direct && (
                  <label>
                    Entry
                    <select
                      className="ui-control"
                      value={s.entry}
                      onChange={(e) => set({ entry: e.target.value })}
                    >
                      <option value="">Choose without rolling</option>
                      {def?.entries.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.min} · {e.text}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <Button
                  variant="primary"
                  leadingIcon={<Dices size={17} />}
                  disabled={direct ? !s.entry : manual && !s.values.trim()}
                  onClick={generate}
                >
                  {direct
                    ? 'Select entry'
                    : detail
                      ? 'Roll detail'
                      : r
                        ? 'Reroll'
                        : open || closed
                          ? 'Ask Oracle'
                          : 'Roll table'}
                </Button>
              </div>
              {detail && (
                <Button onClick={() => set(reset)}>Cancel follow-up</Button>
              )}
            </>
          )}
        </fieldset>
        {s.pending ? (
          <>
            <p>{outcome(s.pending.record)} · History save pending</p>
            <Button onClick={generate}>Retry history save</Button>
          </>
        ) : r ? (
          <div className="mb-result">
            <span className="ui-eyebrow">
              {r.disposition ?? 'Suggestion'} / {fields[s.field]}
            </span>
            {s.modifying ? (
              <>
                <label>
                  Modified suggestion
                  <textarea
                    className="ui-control"
                    value={s.text}
                    onChange={(e) => set({ text: e.target.value })}
                  />
                </label>
                <div className="mb-line">
                  <Button onClick={() => review('modify')}>
                    Save modification
                  </Button>
                  <Button
                    onClick={() =>
                      set({
                        modifying: false,
                        text: r.suggestion ?? outcome(r),
                      })
                    }
                  >
                    Cancel
                  </Button>
                </div>
              </>
            ) : (
              <>
                <h3 aria-live="polite">{r.suggestion ?? outcome(r)}</h3>
                {!detail && child && (
                  <Button
                    size="sm"
                    onClick={() => set({ ...reset, detail: true })}
                  >
                    Follow up · {child.definition.title}
                  </Button>
                )}
                {flat && !flat.ok && <p>{flat.error.message}</p>}
                {link?.mode === 'conditional' && <p>{link.condition}</p>}
                <div className="mb-line">
                  <Button size="sm" onClick={() => review('Kept')}>
                    Keep
                  </Button>
                  <Button size="sm" onClick={() => set({ modifying: true })}>
                    Modify
                  </Button>
                  <Button size="sm" onClick={() => review('Passed')}>
                    Pass
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={detail || link?.mode === 'required'}
                    onClick={useResult}
                  >
                    Use in draft
                  </Button>
                </div>
              </>
            )}
            {s.parent && <Evidence r={s.parent} />}
            <Evidence r={r} />
          </div>
        ) : (
          <p>
            Write freely or generate one detail at a time. Keep and Pass only
            mark history.
          </p>
        )}
      </div>
    </section>
  );
}
