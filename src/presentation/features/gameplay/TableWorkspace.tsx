import { OracleTabs, ToolHeading, Waiting } from './OracleControls';
import { RotateCcw } from 'lucide-react';
import { TableChoices } from './TableChoices';
import { useState } from 'react';
import { useRollWorkspace } from './use-roll-workspace';
import { useOracleTab } from './gameplay-session';
import { AudioLines, Layers, Dices } from 'lucide-react';
import {
  notation,
  origin,
  useCatalog,
  packList,
  promptPreset,
} from './table-catalog';
import { Interpretation, RollHistory, SelectionStatus } from './RollHistory';
import { useApplication } from '@presentation/providers/use-application';

import { Button, Panel } from '@presentation/components/ui';
import { Input, Select, Textarea } from '@presentation/components/forms';
import type { RollPayload } from '@application/gameplay/roll-history';
import type { ApplicationResult } from '@application/shared/application-result';
import type { TableRollInput } from '@application/tables/table-service';
import {
  lastStep,
  pendingLink,
  samePack,
} from '@application/tables/resolution';
import type { Resolution, Step } from '@application/tables/resolution';
import type { FollowInput } from '@application/tables/table-service';
import type { RollWorkspace } from './use-roll-workspace';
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
function ResultCard({ result }: { result: Resolution }) {
  const pack = result.pack;
  return (
    <div className="table-chain">
      {[result, ...(result.steps ?? [])].map((step, index) => (
        <StepCard key={index} result={step} />
      ))}
      {result.skipped ? (
        <small>Follow-up declined</small>
      ) : pendingLink(result) ? (
        <small>Awaiting player decision</small>
      ) : null}
      <small>
        {pack
          ? pack.packTitle +
            ' · ' +
            pack.packId +
            ' · v' +
            pack.packVersion +
            ' · ' +
            (pack.classification === 'official'
              ? 'Declared official · unverified'
              : pack.classification)
          : 'Original pack version unknown'}
      </small>
    </div>
  );
}
function StepCard({ result }: { result: Step }) {
  const link = result.entry.link;
  return (
    <div className="roll-breakdown">
      <span>
        {result.table.title} · v{result.table.version}
      </span>
      <strong className="roll-total">{result.entry.text}</strong>
      {result.roll ? (
        <details>
          <summary>
            Roll details · {notation(result.roll.expression)} ·{' '}
            {result.roll.origin} · Total {result.roll.total}
          </summary>
          <div className="roll-dice">
            {result.roll.values.map((v, i) => (
              <span key={i}>{v}</span>
            ))}
          </div>
          <span>
            Modifier {result.roll.expression.modifier} · Range{' '}
            {result.entry.min}–{result.entry.max}
          </span>
        </details>
      ) : (
        <small>Player-selected · no dice</small>
      )}
      <small>{result.table.source}</small>
      {link && (
        <small>
          {link.mode} → {link.tableId} v{link.version}
          {link.mode === 'conditional' ? ' · ' + link.condition : ''}
        </small>
      )}
    </div>
  );
}
export function Snapshot({ payload }: { payload: RollPayload }) {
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
function FollowUp({
  result,
  index,
  workspace,
}: {
  result: Resolution;
  index: number;
  workspace: RollWorkspace;
}) {
  const { tableService, tableLibrary, openQuestions } = useApplication();
  const { draft, update } = workspace;
  const link = pendingLink(result);
  const current = draft.latest;
  if (!link || !current || !tableService || !tableLibrary || !openQuestions)
    return null;
  const target = tableLibrary.get(link.tableId);
  const key = current.id + '/' + index;
  const text = draft.followValues.get(key) ?? '';
  function follow(input: FollowInput) {
    if (!current || !tableService || !tableLibrary || !openQuestions) return;
    workspace.resolve(
      () => {
        if (current.kind === 'open')
          return {
            kind: 'open',
            result: unwrap(openQuestions.follow(current.result, index, input)),
          };
        if (current.kind === 'table')
          return {
            kind: 'table',
            result: unwrap(
              tableService.follow<Step>(tableLibrary, current.result, input),
            ),
          };
        throw Error('Missing table result.');
      },
      (s) => {
        const followValues = new Map(s.followValues);
        if (input.mode === 'manual') followValues.delete(key);
        // Other prompts are unchanged in the new snapshot.
        return { followValues };
      },
    );
  }
  const available =
    target &&
    target.definition.version === link.version &&
    samePack(target, result.pack);
  return (
    <fieldset
      className="gameplay-fields table-follow"
      disabled={draft.busy || !!draft.pending}
    >
      <legend>
        {current.kind === 'open' ? 'Prompt ' + (index + 1) + ' · ' : ''}
        {link.mode} follow-up
      </legend>
      {link.mode === 'conditional' && <p>{link.condition}</p>}
      {available ? (
        <>
          <strong>
            {target.definition.title} · {notation(target.definition.expression)}
          </strong>
          {draft.manual && (
            <Input
              label="Follow-up dice values (comma separated)"
              value={text}
              onChange={(e) =>
                update({
                  followValues: new Map(draft.followValues).set(
                    key,
                    e.target.value,
                  ),
                })
              }
            />
          )}
          <Button size="sm" onClick={() => follow(dice(draft.manual, text))}>
            {link.mode === 'conditional' ? 'Condition met · ' : ''}
            {draft.manual ? 'Use manual dice' : 'Roll follow-up'}
          </Button>
          <details>
            <summary>
              {link.mode === 'conditional' ? 'Condition met · ' : ''}Choose a
              follow-up entry
            </summary>
            <ol>
              {target.definition.entries.map((e) => (
                <li key={e.id}>
                  <span>
                    {e.min}
                    {e.min === e.max ? '' : '–' + e.max} · {e.text}
                  </span>
                  <Button
                    aria-label={
                      'Choose follow-up entry ' + e.min + ' without rolling'
                    }
                    size="sm"
                    onClick={() => follow({ mode: 'selected', entryId: e.id })}
                  >
                    Choose
                  </Button>
                </li>
              ))}
            </ol>
          </details>
        </>
      ) : (
        <p role="alert">Original linked table unavailable.</p>
      )}
      {link.mode !== 'required' && (
        <Button size="sm" onClick={() => follow({ mode: 'skip' })}>
          {link.mode === 'conditional' ? 'Condition not met' : 'Skip follow-up'}
        </Button>
      )}
    </fieldset>
  );
}
export function OracleWorkspace() {
  const { open } = useOracleTab();
  return open ? <TableWorkspace open /> : <GameplayScreen oracle />;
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
  const { campaignId, selectedCampaign, update, draft, run } = workspace;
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
    pack: string;
    scope: typeof campaignId;
    previous: typeof requests;
    next: typeof requests;
  } | null>(null);
  const catalog = useCatalog();
  if (workspace.blocked) return <SelectionStatus workspace={workspace} />;
  const { pack } = draft;
  const packs = packList(catalog);
  const source = catalog.filter((t) => !pack || t.packId === pack);
  const categories = [
    ...new Set(source.map((t) => t.definition.category)),
  ].sort();
  const term = query.trim().toLowerCase();
  const tables = source.filter(
    ({ definition: t, packTitle, packId }) =>
      (!category || category === t.category) &&
      [t.id, t.title, t.source, t.category, packTitle, packId].some((v) =>
        v.toLowerCase().includes(term),
      ),
  );
  const chosen = tables.some((t) => t.definition.id === selected)
    ? tableLibrary?.get(selected)
    : undefined;
  const locked = busy || pending !== null;
  const record =
    current && workspace.history?.records.find((r) => r.id === current.id);
  const picker = (
    <>
      {' '}
      <div className="table-filters">
        <Input
          label="Search tables"
          placeholder="Search titles or sources"
          value={query}
          onChange={(e) => update({ query: e.target.value })}
        />
        <Select
          label="Category"
          value={category}
          options={[
            { label: 'All categories', value: '' },
            ...categories.map((v) => ({ value: v, label: v })),
          ]}
          onChange={(e) => update({ category: e.target.value })}
        />
      </div>
      <TableChoices
        key={JSON.stringify([query, category, pack, campaignId])}
        tables={tables}
        selected={selected}
        open={open}
        showPack={packs.length > 1}
        update={update}
      />{' '}
      {!tables.length && (
        <p>No tables match your search. Try another category or search term.</p>
      )}
      {chosen ? (
        <div className="table-selected">
          <div>
            <strong>
              {chosen.definition.title} ·{' '}
              {notation(chosen.definition.expression)}
            </strong>
            <small>
              {chosen.packTitle} · {origin(chosen)}
            </small>
          </div>
          <details key={chosen.definition.id}>
            <summary>View entries</summary>
            {!open && (
              <small>Choose an entry to save it without rolling.</small>
            )}
            <p>
              {chosen.definition.source} · {chosen.definition.id} · v
              {chosen.definition.version}
            </p>
            <ol>
              {chosen.definition.entries.map((e) => (
                <li key={e.id}>
                  <b>
                    {e.min}
                    {e.max !== e.min ? '–' + e.max : ''}
                  </b>{' '}
                  <span>{e.text}</span>
                  {!open && (
                    <Button
                      size="sm"
                      aria-label={'Choose entry ' + e.min + ' without rolling'}
                      onClick={() => resolve(e.id)}
                    >
                      Choose
                    </Button>
                  )}
                </li>
              ))}
            </ol>
          </details>
        </div>
      ) : (
        <span className="workspace-muted">
          Choose a table to see its source and entries.
        </span>
      )}
    </>
  );
  function consumeRequests() {
    return manual
      ? { requests: requests.map((r) => ({ ...r, values: '' })) }
      : {};
  }
  const configured = () =>
    requests.map((r) => ({ tableId: r.tableId, dice: dice(manual, r.values) }));
  function resolve(entryId?: string) {
    if (!tableLibrary || !tableService || !openQuestions) return;
    if (open)
      workspace.resolve(
        () => ({
          kind: 'open',
          result: unwrap(openQuestions.ask(question, configured())),
        }),
        () => ({ ...consumeRequests(), values: '' }),
      );
    else if (chosen)
      workspace.resolve(
        () => ({
          kind: 'table',
          result: unwrap(
            tableService.start(
              tableLibrary,
              chosen.definition.id,
              entryId ? { mode: 'selected', entryId } : dice(manual, values),
            ),
          ),
        }),
        manual && !entryId ? { values: '' } : {},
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
      () => ({ ...(index === undefined ? consumeRequests() : {}), values: '' }),
    );
  }
  return (
    <div
      className={
        'gameplay-screen table-workspace' +
        (open ? ' oracle-play' : ' table-play')
      }
    >
      <ToolHeading workspace={workspace} open={open} tables={!open} />
      {!tableLibrary ||
      !contentPersistence ||
      !tableService ||
      !openQuestions ||
      !gameplay ? (
        <Panel heading="Table tools unavailable" />
      ) : (
        <>
          <Panel aria-label="Table library">
            {open && <OracleTabs />}
            <fieldset className="gameplay-fields" disabled={locked}>
              {open && (
                <Textarea
                  label="Open question"
                  placeholder="What do you want to discover?"
                  maxLength={10000}
                  value={question}
                  onChange={(e) => update({ question: e.target.value })}
                />
              )}
              {contentPersistence.degraded && (
                <p role="status">
                  Unavailable packs are excluded. Imports and presets are
                  suspended. History remains readable.
                </p>
              )}
              {catalog.length === 0 ? (
                <div className="table-empty">
                  <Layers size={48} aria-hidden="true" />
                  {contentPersistence.degraded ? (
                    <p>No validated tables are available.</p>
                  ) : (
                    <>
                      <strong>Your library is empty</strong>
                      <p>
                        Start with Street Signals. Six original 1d6 tables for
                        scenes, encounters and prompts. Unofficial, saved
                        locally.
                      </p>
                      <Button
                        onClick={() =>
                          void run(async () => {
                            unwrap(await contentPersistence.installStarter());
                            update({ message: 'Street Signals added.' });
                          })
                        }
                      >
                        Add Street Signals
                      </Button>
                    </>
                  )}
                  <a href="#/settings?tab=content">Content packs in Settings</a>
                </div>
              ) : (
                <>
                  {packs.length > 1 && (
                    <Select
                      label="Source pack"
                      value={pack}
                      options={[
                        { label: 'All packs', value: '' },
                        ...packs.map(({ table: t }) => ({
                          label: t.packTitle + ' · ' + t.packId,
                          value: t.packId,
                        })),
                      ]}
                      onChange={(e) => {
                        setReplace(null);
                        update({
                          pack: e.target.value,
                          category: '',
                          error: '',
                        });
                      }}
                    />
                  )}
                  {open ? (
                    <details
                      className="oracle-picker"
                      key={pack}
                      open={
                        source.length > 0 && source.length <= 5
                          ? true
                          : undefined
                      }
                    >
                      <summary>
                        Choose tables · {tables.length} available
                      </summary>
                      {picker}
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
                    </details>
                  ) : (
                    picker
                  )}
                </>
              )}
              {open ? (
                <>
                  <div className="oracle-preset">
                    <Button
                      size="sm"
                      disabled={contentPersistence.degraded}
                      onClick={() => {
                        const next = promptPreset(catalog, pack);
                        if (!next) {
                          update({
                            error:
                              'Choose one source pack with a distinct Verb, Noun and Adjective table or add tables manually.',
                          });
                          return;
                        }
                        if (requests.length)
                          setReplace({
                            pack,
                            scope: campaignId,
                            previous: requests,
                            next,
                          });
                        else update({ requests: next, error: '' });
                      }}
                    >
                      Verb / Noun / Adjective
                    </Button>
                    <small>
                      {packs.length > 1 && !pack
                        ? 'Choose one source for the preset'
                        : source[0]
                          ? source[0].packTitle + ' · ' + origin(source[0])
                          : 'No source'}{' '}
                      · {requests.length} selected
                    </small>
                  </div>
                  {replace &&
                    replace.scope === campaignId &&
                    replace.pack === pack &&
                    !contentPersistence.degraded &&
                    replace.previous === requests && (
                      <div>
                        <p role="alert">
                          Replace the configured prompts with{' '}
                          {replace.next.map((r) => r.tableId).join(', ')}? This
                          clears their manual dice.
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
                  <div className="oracle-requests">
                    {requests.map((r, i) => (
                      <div className="prompt-request" key={i}>
                        <strong>
                          {catalog
                            .filter((t) => t.definition.id === r.tableId)
                            .map(
                              (t) =>
                                t.definition.title +
                                ' · ' +
                                notation(t.definition.expression) +
                                ' · ',
                            )
                            .join('')}
                          {r.tableId}
                        </strong>
                        {manual && (
                          <Input
                            label={`Prompt ${i + 1} dice values`}
                            value={r.values}
                            onChange={(e) =>
                              update({
                                requests: requests.map((v, j) =>
                                  j === i
                                    ? { ...v, values: e.target.value }
                                    : v,
                                ),
                              })
                            }
                          />
                        )}
                        <Button
                          size="sm"
                          aria-label={`Remove prompt ${i + 1}`}
                          onClick={() =>
                            update({
                              requests: requests.filter((_, j) => j !== i),
                            })
                          }
                        >
                          ×
                        </Button>
                      </div>
                    ))}
                  </div>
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
                leadingIcon={<Dices size={18} />}
                disabled={open ? !question.trim() || !requests.length : !chosen}
                onClick={() => resolve()}
              >
                {open ? 'Generate prompts' : 'Roll table'}
              </Button>
              {!open && catalog.length > 0 && (
                <details className="table-settings">
                  <summary>
                    Roll settings · {manual ? 'Manual' : 'Automatic'} ·{' '}
                    {campaignId ? selectedCampaign?.name : 'Standalone'}
                  </summary>
                  <p>
                    Manual rolls use one value per die. Choose an entry under
                    View entries to bypass dice. Resolve unlinked instructions
                    yourself.
                  </p>
                  <a href="#/settings?tab=content">Manage content packs</a>
                </details>
              )}
            </fieldset>
            {error && <p role="alert">{error}</p>}
            {message && <p role="status">{message}</p>}
            {pending && (
              <Button disabled={busy} onClick={workspace.retry}>
                Retry saving original result
              </Button>
            )}
          </Panel>
          <Panel
            className="table-outcome"
            aria-label="Latest table result"
            heading="Latest result"
            headingIcon={<AudioLines size={18} />}
            actions={
              current?.kind === 'open' ? (
                <small>{current.result.prompts.length} prompts</small>
              ) : current?.kind === 'table' ? (
                <small>
                  {current.result.roll
                    ? current.result.roll.origin + ' roll'
                    : 'Player-selected'}
                </small>
              ) : undefined
            }
          >
            {current ? (
              <>
                {current.kind === 'table' && (
                  <div aria-live="polite">
                    <Snapshot payload={current} />
                    <FollowUp
                      workspace={workspace}
                      index={0}
                      result={current.result}
                    />
                  </div>
                )}
                {current.kind === 'open' && (
                  <>
                    <strong>{current.result.question}</strong>
                    <fieldset className="gameplay-fields" disabled={locked}>
                      <div className="oracle-cards" aria-live="polite">
                        {current.result.prompts.map((p, i) => {
                          const attempt = p.attempts.at(-1);
                          const a = attempt && lastStep(attempt);
                          return (
                            a && (
                              <div key={i}>
                                <small>
                                  {a.table.title} ·{' '}
                                  {a.roll
                                    ? notation(a.roll.expression) +
                                      ' → ' +
                                      a.roll.total
                                    : 'Player-selected'}
                                </small>
                                <strong>{a.entry.text}</strong>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  aria-label={`Reroll prompt ${i + 1}`}
                                  onClick={() => revise(i)}
                                >
                                  <RotateCcw size={16} />
                                </Button>
                              </div>
                            )
                          );
                        })}
                      </div>
                      {manual && (
                        <Input
                          label="Reroll dice values (comma separated)"
                          value={values}
                          onChange={(e) => update({ values: e.target.value })}
                        />
                      )}
                      <div className="oracle-preset">
                        <span>Use any or all of these prompts.</span>
                        <Button
                          size="sm"
                          aria-label="Add configured prompts to result"
                          disabled={!requests.length}
                          onClick={() => revise()}
                        >
                          + Add configured prompts
                        </Button>
                      </div>
                    </fieldset>
                    {current.result.prompts.map((p, i) => {
                      const attempt = p.attempts.at(-1);
                      return (
                        attempt && (
                          <FollowUp
                            key={i}
                            workspace={workspace}
                            result={attempt}
                            index={i}
                          />
                        )
                      );
                    })}
                    <details className="oracle-attempts">
                      <summary>Roll details &amp; attempts</summary>
                      <Snapshot payload={current} />
                    </details>
                  </>
                )}
                {record && (
                  <Interpretation record={record} workspace={workspace} />
                )}
              </>
            ) : open ? (
              <Waiting />
            ) : (
              <div className="table-empty">
                <Layers aria-hidden="true" size={64} />
                <strong>Ready for a prompt</strong>
                <span>Roll the selected table to see a suggestion here.</span>
              </div>
            )}
          </Panel>
          <RollHistory
            inline
            workspace={workspace}
            include={(r) => r.kind === (open ? 'open' : 'table')}
            summary={(r) =>
              r.kind === 'table'
                ? r.result.table.title +
                  ': ' +
                  lastStep(r.result).entry.text +
                  (r.result.roll ? '' : ' · Player-selected')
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
