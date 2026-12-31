import { useState } from 'react';
import { useRollWorkspace } from './use-roll-workspace';
import { useOracleTab } from './gameplay-session';
import { RollHistory, SelectionStatus } from './RollHistory';
import { useApplication } from '@presentation/providers/use-application';

import { Button, Panel, SectionHeading } from '@presentation/components/ui';
import { Input, Select, Textarea } from '@presentation/components/forms';
import type { RollPayload } from '@application/gameplay/roll-history';
import type { ApplicationResult } from '@application/shared/application-result';
import type { TableRollInput } from '@application/tables/table-service';
import type { TableResult } from '@domain/tables/index';
import { GameplayScreen } from './GameplayScreen';
import './gameplay.css';
import './tables.css';

function unwrap<T>(result: ApplicationResult<T>): T {
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}
function dice(manual: boolean, text: string): TableRollInput {
  return manual
    ? {
        mode: 'manual',
        values: text.split(',').map((v) => (v.trim() ? Number(v) : NaN)),
      }
    : { mode: 'automatic' };
}
function ResultCard({ result }: { result: TableResult }) {
  return (
    <div className="roll-breakdown">
      <span>
        {result.table.title} · v{result.table.version}
      </span>
      <strong className="roll-total">{result.entry.text}</strong>
      <div className="roll-dice">
        {result.roll.values.map((v, i) => (
          <span key={i}>{v}</span>
        ))}
      </div>
      <span>
        Total {result.roll.total} · Modifier {result.roll.expression.modifier} ·{' '}
        {result.roll.origin}
      </span>
      <small>{result.table.source}</small>
    </div>
  );
}
function Snapshot({ payload }: { payload: RollPayload }) {
  if (payload.kind === 'table') return <ResultCard result={payload.result} />;
  if (payload.kind !== 'open') return null;
  return (
    <div className="table-prompts">
      <strong>{payload.result.question}</strong>
      {payload.result.prompts.map((p, i) => (
        <div key={i}>
          <small>
            {p.classification} · {p.packId}
          </small>
          {p.attempts.map((a, j) => (
            <details key={j} open={j === p.attempts.length - 1}>
              <summary>
                Attempt {j + 1}
                {j === p.attempts.length - 1 ? ' · Latest' : ''}
              </summary>
              <ResultCard result={a} />
            </details>
          ))}
        </div>
      ))}
    </div>
  );
}
export function OracleWorkspace() {
  const { open, setOpen } = useOracleTab();
  return (
    <>
      <div className="table-toolbar">
        <Button
          {...(!open ? { variant: 'primary' as const } : {})}
          onClick={() => setOpen(false)}
        >
          Closed Questions
        </Button>
        <Button
          {...(open ? { variant: 'primary' as const } : {})}
          onClick={() => setOpen(true)}
        >
          Open Questions
        </Button>
      </div>
      {open ? <TableWorkspace open /> : <GameplayScreen oracle />}
    </>
  );
}
export function TableWorkspace({ open = false }: { open?: boolean }) {
  const {
    tableLibrary,
    contentPersistence,
    tableService,
    openQuestions,
    gameplay,
  } = useApplication();
  const workspace = useRollWorkspace(open ? 'open' : 'table');
  const {
    campaignId,
    standalone,
    setStandalone,
    selectedCampaign,
    update,
    draft,
    run,
  } = workspace;
  const {
    query,
    category,
    selected,
    manual,
    values,
    question,
    requests,
    latest: current,
    pending,
    busy,
    message,
    error,
  } = draft;
  const [replace, setReplace] = useState<{
    scope: typeof campaignId;
    previous: typeof requests;
    next: typeof requests;
  } | null>(null);
  if (workspace.blocked) return <SelectionStatus workspace={workspace} />;
  const tables = tableLibrary?.search(query, category || undefined) ?? [];
  const chosen = tables.find((t) => t.definition.id === selected);
  function consumeRequests() {
    return manual
      ? { requests: requests.map((r) => ({ ...r, values: '' })) }
      : {};
  }
  const configured = () =>
    requests.map((r) => ({ tableId: r.tableId, dice: dice(manual, r.values) }));
  function resolve() {
    if (!tableService || !openQuestions) return;
    if (open)
      workspace.resolve(
        () => ({
          kind: 'open',
          result: unwrap(openQuestions.ask(question, configured())),
        }),
        consumeRequests,
      );
    else if (chosen)
      workspace.resolve(
        () => ({
          kind: 'table',
          result: unwrap(
            tableService.roll(chosen.definition, dice(manual, values)),
          ),
        }),
        manual ? { values: '' } : {},
      );
  }
  function revise(index?: number) {
    if (!openQuestions || current?.kind !== 'open') return;
    workspace.resolve(
      () => ({
        kind: 'open',
        result: unwrap(
          index === undefined
            ? openQuestions.add(current.result, configured())
            : openQuestions.reroll(current.result, index, dice(manual, values)),
        ),
      }),
      index === undefined ? consumeRequests : manual ? { values: '' } : {},
    );
  }
  return (
    <div className="gameplay-screen table-workspace">
      <SectionHeading
        title={open ? 'Open Questions' : 'Random Tables'}
        eyebrow="Gameplay"
        description={
          open
            ? 'Generate prompts and decide what they mean.'
            : 'Choose a table and roll for inspiration.'
        }
      />
      {!tableLibrary ||
      !contentPersistence ||
      !tableService ||
      !openQuestions ||
      !gameplay ? (
        <Panel heading="Table tools unavailable" />
      ) : (
        <>
          <Panel heading="Table library">
            <details className="table-settings">
              <summary>
                Roll settings · {manual ? 'Manual' : 'Automatic'} ·{' '}
                {campaignId ? selectedCampaign?.name : 'Standalone'}
              </summary>
              <label>
                <input
                  type="checkbox"
                  disabled={!selectedCampaign}
                  checked={!selectedCampaign || standalone}
                  onChange={(e) => setStandalone(e.target.checked)}
                />{' '}
                Standalone roll
              </label>
              <p>
                {campaignId ? selectedCampaign?.name : 'Standalone history'}
              </p>
              <label>
                <input
                  type="checkbox"
                  disabled={busy || pending !== null}
                  checked={manual}
                  onChange={(e) => update({ manual: e.target.checked })}
                />{' '}
                {open ? 'Manual prompt dice' : 'Manual table dice'}
              </label>
            </details>

            <fieldset
              className="gameplay-fields"
              disabled={busy || pending !== null}
            >
              <Input
                label="Search tables"
                value={query}
                onChange={(e) => update({ query: e.target.value })}
              />
              <Select
                label="Category"
                value={category}
                options={[
                  { value: '', label: 'All categories' },
                  ...tableLibrary
                    .categories()
                    .map((v) => ({ value: v, label: v })),
                ]}
                onChange={(e) => update({ category: e.target.value })}
              />
              <div className="table-card-grid" aria-label="Available tables">
                {tables.map((t) => (
                  <button
                    type="button"
                    key={t.definition.id}
                    className="table-choice"
                    aria-pressed={selected === t.definition.id}
                    onClick={() => {
                      update({
                        selected: t.definition.id,
                        ...(!open && selected !== t.definition.id
                          ? { values: '' }
                          : {}),
                      });
                    }}
                  >
                    <strong>{t.definition.title}</strong>
                    <small>
                      {t.definition.category} · {t.definition.expression.count}d
                      {t.definition.expression.sides}
                    </small>
                    <small>{t.classification}</small>
                  </button>
                ))}
              </div>
              {tables.length === 0 && (
                <p>
                  {tableLibrary.search().length === 0
                    ? 'Your library is empty. Open Content packs below and install a pack to get started.'
                    : 'No tables match your search. Try another category or search term.'}
                </p>
              )}
              {chosen && (
                <p>
                  {chosen.definition.category} · {chosen.classification} ·{' '}
                  {chosen.definition.expression.count}d
                  {chosen.definition.expression.sides} ·{' '}
                  {chosen.definition.source}
                </p>
              )}
              {open ? (
                <>
                  <Textarea
                    label="Open question"
                    value={question}
                    onChange={(e) => update({ question: e.target.value })}
                  />
                  <div className="table-toolbar">
                    <Button
                      disabled={!chosen || requests.length >= 100}
                      onClick={() =>
                        update({
                          requests: [
                            ...requests,
                            { tableId: selected, values: '' },
                          ],
                        })
                      }
                    >
                      Add table
                    </Button>
                    <Button
                      onClick={() => {
                        const all = tableLibrary.search();
                        const matches = ['verb', 'noun', 'adjective'].map(
                          (word) =>
                            all.filter((t) =>
                              [t.definition.title, t.definition.category].some(
                                (v) =>
                                  [word, word + 's'].includes(
                                    v.trim().toLowerCase(),
                                  ),
                              ),
                            ),
                        );
                        if (matches.some((m) => m.length !== 1)) {
                          update({
                            error:
                              'Preset requires exactly one matching Verb, Noun and Adjective table. Select tables manually.',
                          });
                          return;
                        }
                        const next = matches.flatMap((m) =>
                          m.map((t) => ({
                            tableId: t.definition.id,
                            values: '',
                          })),
                        );
                        if (requests.length)
                          setReplace({
                            scope: campaignId,
                            previous: requests,
                            next,
                          });
                        else update({ requests: next, error: '' });
                      }}
                    >
                      Verb / Noun / Adjective
                    </Button>
                  </div>
                  {replace &&
                    replace.scope === campaignId &&
                    replace.previous === requests && (
                      <div>
                        <p role="alert">
                          Replace the configured prompts? This clears their
                          manual dice.
                        </p>
                        <Button onClick={() => setReplace(null)}>
                          Cancel replacement
                        </Button>
                        <Button
                          onClick={() => {
                            update({ requests: replace.next, error: '' });
                            setReplace(null);
                          }}
                        >
                          Replace configured prompts
                        </Button>
                      </div>
                    )}
                  {requests.map((r, i) => (
                    <div className="roll-breakdown" key={i}>
                      <strong>
                        {tableLibrary.get(r.tableId)?.definition.title ??
                          r.tableId}
                      </strong>
                      {manual && (
                        <Input
                          label={`Prompt ${i + 1} dice values`}
                          value={r.values}
                          onChange={(e) =>
                            update({
                              requests: requests.map((v, j) =>
                                j === i ? { ...v, values: e.target.value } : v,
                              ),
                            })
                          }
                        />
                      )}
                      <Button
                        onClick={() =>
                          update({
                            requests: requests.filter((_, j) => j !== i),
                          })
                        }
                      >
                        Remove prompt {i + 1}
                      </Button>
                    </div>
                  ))}
                </>
              ) : (
                manual && (
                  <Input
                    label="Dice values (comma separated)"
                    value={values}
                    onChange={(e) => update({ values: e.target.value })}
                  />
                )
              )}
              <Button
                variant="primary"
                disabled={open ? !question.trim() || !requests.length : !chosen}
                onClick={resolve}
              >
                {open ? 'Generate prompts' : 'Roll table'}
              </Button>
              <details
                className="table-settings"
                open={tableLibrary.search().length === 0 ? true : undefined}
              >
                <summary>Content packs</summary>
                <p>
                  Install a compatible JSON pack once. Your tables are saved
                  locally.
                </p>
                <label>
                  Import JSON content pack
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file)
                        void run(async () => {
                          if (file.size > 10000000)
                            throw new Error('Pack exceeds size limit.');
                          const count = unwrap(
                            await contentPersistence.importJson(
                              await file.text(),
                            ),
                          );
                          update({ message: `Imported ${count} tables.` });
                        });
                    }}
                  />
                </label>
              </details>
            </fieldset>
            {error && <p role="alert">{error}</p>}
            {message && <p role="status">{message}</p>}
            {pending && (
              <Button disabled={busy} onClick={workspace.retry}>
                Retry saving original result
              </Button>
            )}
          </Panel>
          <Panel heading="Latest result">
            {current ? (
              <>
                <Snapshot payload={current} />
                {current.kind === 'open' && (
                  <fieldset
                    className="gameplay-fields"
                    disabled={busy || pending !== null}
                  >
                    {manual && (
                      <Input
                        label="Reroll dice values (comma separated)"
                        value={values}
                        onChange={(e) => update({ values: e.target.value })}
                      />
                    )}
                    <div className="table-toolbar">
                      {current.result.prompts.map((_, i) => (
                        <Button key={i} onClick={() => revise(i)}>
                          Reroll prompt {i + 1}
                        </Button>
                      ))}
                    </div>
                    <Button
                      disabled={!requests.length}
                      onClick={() => revise()}
                    >
                      Add configured prompts to result
                    </Button>
                  </fieldset>
                )}
              </>
            ) : (
              <p>
                Choose a table or configure prompts, then roll to see your
                result here.
              </p>
            )}
          </Panel>
          <RollHistory
            workspace={workspace}
            include={(r) => r.kind === (open ? 'open' : 'table')}
            summary={(r) =>
              r.kind === 'table'
                ? r.result.table.title + ': ' + r.result.entry.text
                : r.kind === 'open'
                  ? r.result.question
                  : r.kind
            }
            render={(r) => <Snapshot payload={r} />}
          />
        </>
      )}
    </div>
  );
}
