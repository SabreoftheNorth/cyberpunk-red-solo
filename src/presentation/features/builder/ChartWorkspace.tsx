import { rosterPath } from '../campaigns/rosters';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Activity, ListOrdered, Dices } from 'lucide-react';
import { Button } from '@presentation/components/ui';
import { Dialog } from '@presentation/components/overlays/Dialog';
import { useApplication } from '@presentation/providers/use-application';
import { createQuery } from '@application/queries/query';
import type {
  ChartCommand,
  Scope,
  GenerationRequest,
} from '@application/preparation';
import {
  BEAT_TYPES,
  firstMiddleBeat,
  beatExpression,
  chartGuidance,
  pendingHookFollowUp,
} from '@domain/narrative/beat-charts';
import type {
  Beat,
  BeatAlternative,
  BeatChart,
  BeatType,
  ChartOwner,
  BeatId,
} from '@domain/narrative/beat-charts';
import type { Scene } from '@domain/narrative/scenes';
import { Evidence } from './Generator';
import { useBuilder, unwrap } from './session';
import { notation } from '../gameplay/table-catalog';
import './chart.css';

type Props = {
  scope: Scope;
  owner: ChartOwner;
  title: string;
  back: string;
  archived: boolean;
};
type Task =
  | 'append'
  | 'first'
  | 'offer'
  | 'lookup'
  | 'edit'
  | 'follow'
  | 'interpret'
  | 'complete'
  | 'notes'
  | 'scenes';
type DialogState = { task: Task; alt?: BeatAlternative; role?: BeatType };
const label = (s: string) => s[0]?.toUpperCase() + s.slice(1);
const number = (i: number) => String(i + 1).padStart(2, '0');
const selected = (b: Beat) => b.alternatives.find((a) => a.id === b.selectedId);
function status(b: Beat, c: BeatChart) {
  const parts = [
    b.id === c.currentId ? 'Current' : '',
    b.status !== 'pending'
      ? label(b.status)
      : b.id !== c.currentId
        ? 'Upcoming'
        : '',
    !b.alternatives.length ? 'Undiscovered' : '',
  ];
  return parts.filter(Boolean).join(' · ');
}
export function ChartWorkspace({ scope, owner, title, back, archived }: Props) {
  const app = useApplication();
  const {
    preparationServices: { charts, generate, availability },
    ids,
    gameplay,
  } = useBuilder();
  const [chart, setChart] = useState<BeatChart | null>();
  const [scenes, setScenes] = useState<readonly Scene[]>([]);
  const [focus, pick] = useState<BeatId | null>(null);
  const [busy, lock] = useState(false);

  const [passed, mark] = useState<Set<string>>(new Set());
  const [error, fail] = useState('');
  const [loading, loadingChart] = useState(true);
  const [tick, refresh] = useState(0);
  const [modal, show] = useState<DialogState>();
  const [text, write] = useState('');
  const [links, link] = useState<Beat['sceneIds']>([]);
  const [manual, mode] = useState('automatic');
  const [authored, type] = useState<BeatType>('hook');
  const [retry, retain] = useState<() => Promise<void>>();
  const ctx = () => app.executionContexts.create();
  useEffect(() => {
    let live = true;
    async function load() {
      const c = unwrap(await charts.get(scope, owner));
      const history = c?.beats.some((b) =>
        b.alternatives.some((a) => a.source.kind === 'table'),
      )
        ? await gameplay.list(scope)
        : null;
      if (live && history?.ok)
        mark(
          new Set(
            history.value
              .filter((r) => r.disposition === 'Passed')
              .map((r) => r.id),
          ),
        );
      const rows = scope
        ? unwrap(
            await app.sceneServices.queries.list.execute(
              createQuery('scene.list', { campaignId: scope }),
              app.executionContexts.create(),
            ),
          )
        : [];
      if (live) {
        setChart(c);
        setScenes(rows);
        pick(c?.currentId ?? null);
        fail('');
      }
    }
    loadingChart(true);
    void load()
      .catch((e) => {
        if (live) fail(String(e));
      })
      .finally(() => {
        if (live) loadingChart(false);
      });
    return () => {
      live = false;
    };
  }, [app, charts, scope, owner, tick, gameplay]);
  useEffect(() => {
    if (!modal && !retry) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [modal, retry]);
  const beat = chart?.beats.find((b) => b.id === focus) ?? chart?.beats[0];
  useEffect(() => {
    if (!beat) return;
    const list = document.querySelector<HTMLElement>('.bc-list');
    const node = list?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (list && node) {
      const visible = list.getBoundingClientRect(),
        rect = node.getBoundingClientRect();
      if (rect.bottom > visible.bottom)
        list.scrollTop += rect.bottom - visible.bottom;
      if (rect.top < visible.top) list.scrollTop += rect.top - visible.top;
    }
  }, [beat, chart?.revision]);
  const index = beat && chart ? chart.beats.indexOf(beat) : 0;
  const chosen = beat && selected(beat);
  const guide = chart && chartGuidance(chart);
  const next = guide?.next;
  function run(work: () => Promise<void>) {
    if (busy || loading) return;
    lock(true);
    fail('');
    void work()
      .catch((e) => fail(e instanceof Error ? e.message : String(e)))
      .finally(() => lock(false));
  }
  async function save(cmd: ChartCommand) {
    if (!chart) return;
    const changed = unwrap(await charts.change(chart, cmd, ctx()));
    setChart(changed);
    if (cmd.type === 'append' || cmd.type === 'first-middle') pick(cmd.id);
    retain(undefined);
    show(undefined);
    write('');
  }
  function commit(cmd: ChartCommand) {
    run(() => save(cmd));
  }
  function open(state: DialogState, value = '') {
    fail('');
    write(value);
    link(beat?.sceneIds ?? []);
    mode('automatic');
    show(state);
  }
  function append(t: BeatType, custom = false) {
    commit({
      type: 'append',
      id: ids.generate('beat'),
      placement: { type: t, mode: custom ? 'authored' : 'guided' },
    });
  }
  const task = modal?.task,
    alt = modal?.alt,
    role = modal?.role;
  const table = role && availability({ role });
  function roll() {
    run(async () => {
      if (!beat) return;
      const dice =
        manual === 'automatic'
          ? { mode: 'automatic' as const }
          : {
              mode: 'manual' as const,
              values: [/^\d+$/.test(text.trim()) ? Number(text) : NaN],
            };
      const request: GenerationRequest = role
        ? {
            type: 'lookup',
            choice: { role },
            input:
              manual === 'selected'
                ? { mode: 'selected', entryId: text }
                : dice,
          }
        : { type: 'first-middle', dice };
      const op = unwrap(await generate(scope, request));
      const cmd: ChartCommand = role
        ? {
            type: alt ? 'hook-follow' : 'lookup',
            id: beat.id,
            alternative: alt?.id ?? ids.generate('beat-alternative'),
            rollId: op.record.id,
          }
        : {
            type: 'first-middle',
            id: ids.generate('beat'),
            rollId: op.record.id,
          };
      const retrySave = async () => {
        unwrap(await op.save());
        await save(cmd);
      };
      retain(() => retrySave);
      await retrySave();
    });
  }
  function submit() {
    if (task === 'append') return append(authored, true);
    if (!beat) return;
    const id = beat.id;
    switch (task) {
      case 'first':
      case 'lookup':
      case 'follow':
        return roll();
      case 'offer':
      case 'interpret':
        return commit({
          type: 'beat',
          id,
          edit: {
            type: alt ? 'follow-hook' : 'offer',
            id: alt?.id ?? ids.generate('beat-alternative'),
            source: { kind: 'authored', text },
          },
        });
      case 'edit':
        if (alt)
          commit({
            type: 'beat',
            id,
            edit: { type: 'edit', id: alt.id, expected: alt.text, text },
          });
        return;
      case 'complete':
        return commit({
          type: 'beat',
          id,
          edit: { type: 'complete', outcome: text },
        });
      case 'scenes':
        return commit({
          type: 'beat',
          id,
          edit: { type: 'scenes', sceneIds: links },
        });
      case 'notes':
        return commit({
          type: 'beat',
          id,
          edit: { type: 'notes', notes: text },
        });
    }
  }
  const titles = {
    append: 'Authored placement',
    first: 'First middle Beat',
    lookup: 'Discover ' + (role ? label(role) : ''),
    follow: 'Hook follow-up · ' + (role ? label(role) : ''),
    offer: 'Write alternative',
    interpret: 'Interpret Hook',
    edit: 'Edit alternative',
    complete: 'Complete Beat',
    notes: 'Narrative notes',
    scenes: 'Link scenes',
  };
  const rolling = task === 'first' || !!role;
  const alert = error && <p role="alert">{error}</p>;
  return (
    <div className="workspace-page mb bc">
      <div className="mb-bar">
        <div>
          <span className="ui-eyebrow">
            {scope ? 'Campaign' : 'Standalone'} / {owner.kind} · {title}
          </span>
          <h1>Beat Chart</h1>
        </div>
        <div className="mb-line">
          {owner.kind === 'mission' && scope && (
            <Link to={rosterPath(scope, 'missions', owner.id)}>
              Mission details
            </Link>
          )}
          <Link to={back}>
            ← {owner.kind === 'draft' ? 'Mission Builder' : 'Draft library'}
          </Link>
          {chart && (
            <span role="status">
              {archived
                ? 'Archived · Read only'
                : busy
                  ? 'Saving…'
                  : 'Saved · Revision ' + chart.revision}
            </span>
          )}
          <Button
            size="sm"
            disabled={busy || loading}
            onClick={() => refresh((v) => v + 1)}
          >
            Reload chart
          </Button>
        </div>
      </div>
      {!modal && alert}
      {chart === undefined && !error && <p>Loading chart…</p>}
      {chart === null && (
        <section className="mb-launch">
          <span className="ui-eyebrow">Mission structure</span>
          <h2>{archived ? 'No chart prepared' : 'Start with a Hook'}</h2>
          <p>
            Plan the whole mission or discover one Beat at a time. Nothing rolls
            or advances automatically.
          </p>
          {!archived && (
            <div>
              <Button
                variant="primary"
                disabled={busy || loading}
                onClick={() =>
                  run(async () =>
                    setChart(unwrap(await charts.create(scope, owner, ctx()))),
                  )
                }
              >
                Create Beat Chart
              </Button>
            </div>
          )}
        </section>
      )}
      {chart && guide && (
        <div className="bc-grid">
          <section className="mb-pane">
            <div className="mb-head">
              <ListOrdered size={18} />
              Sequence
              <span>
                {chart.beats.filter((b) => b.status === 'completed').length} /{' '}
                {chart.beats.length} complete
              </span>
            </div>
            <div className="bc-list">
              {chart.beats.map((b, i) => (
                <button
                  key={b.id}
                  className={
                    'bc-node ' +
                    b.status +
                    (b.id === chart.currentId ? ' current' : '')
                  }
                  aria-pressed={b === beat}
                  onClick={() => pick(b.id)}
                >
                  <b>{number(i)}</b>
                  <span>
                    {label(b.placement.type)}
                    <small>
                      {status(b, chart)}
                      {b.placement.mode === 'authored' ||
                      guide.deviations.includes(b.id)
                        ? ' · Authored order'
                        : ''}
                    </small>
                  </span>
                  <em>{b.alternatives.length || '?'}</em>
                </button>
              ))}
            </div>
            {!archived && (
              <fieldset disabled={busy || loading} className="mb-body bc-next">
                <span className="ui-eyebrow">Extend sequence</span>
                <div className="mb-line">
                  {next === 'first-middle' ? (
                    <Button
                      variant="primary"
                      onClick={() => open({ task: 'first' })}
                    >
                      First middle Beat
                    </Button>
                  ) : (
                    next && (
                      <Button variant="primary" onClick={() => append(next)}>
                        + {label(next)}
                      </Button>
                    )
                  )}
                  {guide.canChooseClimax && (
                    <Button onClick={() => append('climax')}>+ Climax</Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => open({ task: 'append' })}
                  >
                    Custom order
                  </Button>
                </div>
                <p>
                  {guide.threeCyclesReached
                    ? 'Three cycles reached. Continue or choose a Climax.'
                    : next === 'resolution'
                      ? 'Add a Resolution when ready.'
                      : next
                        ? 'Three middle cycles are guidance only.'
                        : 'Guided sequence ends here.'}
                </p>
              </fieldset>
            )}
          </section>
          {!beat ? (
            <section className="mb-launch">
              <h2>Undiscovered</h2>
              <p>
                Add a position, then write or generate alternatives. Set the
                current Beat separately.
              </p>
            </section>
          ) : (
            <section className="mb-pane mb-generator bc-focus" key={beat.id}>
              <div className="mb-head" aria-live="polite">
                <Activity size={19} />
                Beat {number(index)}
                <span>{status(beat, chart)}</span>
              </div>
              <div className="mb-body">
                <div className="mb-bar">
                  <h2>{label(beat.placement.type)}</h2>
                  {!archived && (
                    <fieldset disabled={busy || loading} className="mb-line">
                      <Button
                        size="sm"
                        aria-label="Move earlier"
                        disabled={!index}
                        onClick={() =>
                          commit({
                            type: 'move',
                            id: beat.id,
                            index: index - 1,
                          })
                        }
                      >
                        <ArrowUp size={17} />
                      </Button>
                      <Button
                        size="sm"
                        aria-label="Move later"
                        disabled={index === chart.beats.length - 1}
                        onClick={() =>
                          commit({
                            type: 'move',
                            id: beat.id,
                            index: index + 1,
                          })
                        }
                      >
                        <ArrowDown size={17} />
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          commit({
                            type: 'current',
                            id: beat.id === chart.currentId ? null : beat.id,
                          })
                        }
                      >
                        {beat.id === chart.currentId
                          ? 'Clear current'
                          : 'Set current'}
                      </Button>
                    </fieldset>
                  )}
                </div>
                <p>
                  {beat.placement.mode === 'authored'
                    ? 'Authored placement'
                    : guide.deviations.includes(beat.id)
                      ? 'Outside guided order'
                      : 'Solo guidance'}{' '}
                  {beat.placement.mode === 'guided' &&
                    beat.placement.first &&
                    ' · ' +
                      (beat.placement.first.method === 'coin'
                        ? beat.placement.first.face
                        : 'd6 ' +
                          beat.placement.first.value +
                          ' · ' +
                          beat.placement.first.origin)}
                </p>
                {chosen && (
                  <div className="bc-chosen">
                    <span className="ui-eyebrow">Selected situation</span>
                    <h3>{chosen.text}</h3>
                    {chosen.outcome && <p>Outcome · {chosen.outcome}</p>}
                  </div>
                )}
                {!archived && (
                  <fieldset disabled={busy || loading} className="mb-line">
                    {beat.status === 'pending' ? (
                      <>
                        <Button
                          variant="primary"
                          disabled={!chosen}
                          onClick={() =>
                            open({ task: 'complete' }, chosen?.outcome)
                          }
                        >
                          Complete Beat
                        </Button>
                        <Button
                          onClick={() =>
                            commit({
                              type: 'beat',
                              id: beat.id,
                              edit: { type: 'skip' },
                            })
                          }
                        >
                          Skip
                        </Button>
                      </>
                    ) : (
                      <Button
                        onClick={() =>
                          commit({
                            type: 'beat',
                            id: beat.id,
                            edit: { type: 'reopen' },
                          })
                        }
                      >
                        Reopen
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={() => open({ task: 'notes' }, beat.notes)}
                    >
                      Notes
                    </Button>
                    {scope && (
                      <Button
                        size="sm"
                        onClick={() => open({ task: 'scenes' })}
                      >
                        Link scenes
                      </Button>
                    )}
                  </fieldset>
                )}
                {beat.notes && <p className="bc-copy">{beat.notes}</p>}
                {!!beat.sceneIds.length && (
                  <p>
                    Scenes ·{' '}
                    {scope &&
                      beat.sceneIds.map((id) => (
                        <Link key={id} to={rosterPath(scope, 'scenes', id)}>
                          {scenes.find((x) => x.id === id)?.title ??
                            'Unavailable'}{' '}
                          ↗{' '}
                        </Link>
                      ))}
                  </p>
                )}
                <div className="mb-bar bc-divider">
                  <h2>Alternatives · {beat.alternatives.length}</h2>
                  {!archived && beat.status === 'pending' && (
                    <fieldset disabled={busy || loading} className="mb-line">
                      <Button onClick={() => open({ task: 'offer' })}>
                        Write alternative
                      </Button>
                      <Button
                        leadingIcon={<Dices size={16} />}
                        onClick={() =>
                          open({ task: 'lookup', role: beat.placement.type })
                        }
                      >
                        {beat.alternatives.length ? 'Roll another' : 'Discover'}{' '}
                        · {notation(beatExpression(beat.placement.type))}
                      </Button>
                    </fieldset>
                  )}
                </div>
                {!beat.alternatives.length && (
                  <p>
                    No content revealed. Write a situation or choose a lookup,
                    then select an alternative to complete this Beat.
                  </p>
                )}
                {beat.alternatives.map((a, i) => {
                  const follow = pendingHookFollowUp(a);
                  const source =
                    a.followUp?.kind === 'table' ? a.followUp : a.source;
                  const roll =
                    source.kind === 'table' ? source.lookup.record : null;
                  const declined = roll && passed.has(roll.id);
                  return (
                    <article
                      key={a.id}
                      className={'bc-option' + (a === chosen ? ' chosen' : '')}
                    >
                      <div>
                        <span className="ui-eyebrow">
                          {number(i)} /{' '}
                          {a === chosen
                            ? 'Selected'
                            : a.source.kind === 'table'
                              ? 'Generated'
                              : 'Authored'}
                          {declined ? ' · Passed' : ''}
                        </span>
                        {a !== chosen && <p className="bc-copy">{a.text}</p>}
                        {a !== chosen && a.outcome && (
                          <p>Outcome · {a.outcome}</p>
                        )}
                        {[a.source, a.followUp].map((src, j) =>
                          src?.kind === 'table' ? (
                            <Evidence key={j} r={src.lookup.record} />
                          ) : src?.kind === 'inspired' ? (
                            src.evidence.map((r) => (
                              <Evidence key={r.id} r={r} />
                            ))
                          ) : src && src.text !== a.text ? (
                            <details key={j}>
                              <summary>Original wording</summary>
                              {src.text}
                            </details>
                          ) : null,
                        )}
                      </div>
                      {!archived && beat.status === 'pending' && (
                        <fieldset
                          className="mb-line"
                          disabled={busy || loading}
                        >
                          {roll &&
                            roll.campaignId === scope &&
                            a !== chosen && (
                              <Button
                                size="sm"
                                onClick={() =>
                                  run(async () => {
                                    unwrap(
                                      await gameplay.review(roll.id, scope, {
                                        field: 'disposition',
                                        value: declined ? null : 'Passed',
                                        expected: declined ? 'Passed' : null,
                                      }),
                                    );
                                    const updated = new Set(passed);
                                    if (declined) updated.delete(roll.id);
                                    else updated.add(roll.id);
                                    mark(updated);
                                  })
                                }
                              >
                                {declined ? 'Undo pass' : 'Pass'}
                              </Button>
                            )}
                          {follow ? (
                            <>
                              <Button
                                size="sm"
                                onClick={() =>
                                  open({ task: 'follow', role: follow, alt: a })
                                }
                              >
                                Follow up · {label(follow)}
                              </Button>
                              <Button
                                size="sm"
                                onClick={() =>
                                  open({ task: 'interpret', alt: a })
                                }
                              >
                                Interpret
                              </Button>
                            </>
                          ) : (
                            <>
                              {a !== chosen && (
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    commit({
                                      type: 'beat',
                                      id: beat.id,
                                      edit: {
                                        type: 'select',
                                        id: a.id,
                                        expected: beat.selectedId,
                                      },
                                    })
                                  }
                                >
                                  Select
                                </Button>
                              )}
                              <Button
                                size="sm"
                                onClick={() =>
                                  open({ task: 'edit', alt: a }, a.text)
                                }
                              >
                                Edit
                              </Button>
                            </>
                          )}
                        </fieldset>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
      <Dialog
        open={!!modal}
        title={task ? titles[task] : 'Chart'}
        onClose={() => {
          if (
            !busy &&
            (!retry ||
              window.confirm(
                'Stop this retry? Check History and reload the chart before rolling again.',
              ))
          ) {
            retain(undefined);
            show(undefined);
            fail('');
          }
        }}
        footer={
          <Button
            disabled={
              busy ||
              !!(table && !table.ok && !retry) ||
              !!(rolling && manual !== 'automatic' && !text && !retry)
            }
            variant="primary"
            onClick={() => (retry ? run(retry) : submit())}
          >
            {retry
              ? 'Retry save'
              : rolling
                ? manual === 'selected'
                  ? 'Use entry'
                  : manual === 'manual'
                    ? 'Use reading'
                    : 'Roll ' + (role ? notation(beatExpression(role)) : '1d6')
                : task === 'complete'
                  ? 'Confirm completion'
                  : task === 'append'
                    ? 'Add position'
                    : 'Save'}
          </Button>
        }
      >
        {modal && (
          <fieldset className="mb-body" disabled={busy || !!retry}>
            {task === 'append' ? (
              <label>
                Authored order · choose any position
                <select
                  className="ui-control"
                  value={authored}
                  onChange={(e) => type(e.target.value as BeatType)}
                >
                  {BEAT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {label(t)}
                    </option>
                  ))}
                </select>
              </label>
            ) : rolling ? (
              <>
                {task === 'first' && (
                  <>
                    <p>
                      Odd or heads → Cliffhanger. Even or tails → Development.
                      Record a coin face or use a d6.
                    </p>
                    <div className="mb-line">
                      {(['heads', 'tails'] as const).map((face) => (
                        <Button
                          key={face}
                          onClick={() =>
                            commit({
                              type: 'append',
                              id: ids.generate('beat'),
                              placement: {
                                mode: 'guided',
                                type: unwrap(
                                  firstMiddleBeat({ method: 'coin', face }),
                                ),
                                first: { method: 'coin', face },
                              },
                            })
                          }
                        >
                          {label(face)}
                        </Button>
                      ))}
                    </div>
                  </>
                )}
                {table && !table.ok ? (
                  <p>
                    {table.error.message} Close to write your own alternative.
                  </p>
                ) : (
                  <>
                    <div className="mb-line">
                      {[
                        'automatic',
                        'manual',
                        ...(role ? ['selected'] : []),
                      ].map((v) => (
                        <Button
                          key={v}
                          aria-pressed={manual === v}
                          onClick={() => {
                            mode(v);
                            write('');
                          }}
                        >
                          {v === 'selected' ? 'Choose entry' : label(v)}
                        </Button>
                      ))}
                    </div>
                    {manual === 'manual' && (
                      <label>
                        Die reading
                        <input
                          className="ui-control"
                          inputMode="numeric"
                          value={text}
                          onChange={(e) => write(e.target.value)}
                        />
                      </label>
                    )}
                    {manual === 'selected' && table?.ok && (
                      <label>
                        Entry
                        <select
                          className="ui-control"
                          value={text}
                          onChange={(e) => write(e.target.value)}
                        >
                          <option value="">Choose without rolling</option>
                          {table.value.definition.entries.map((e) => (
                            <option key={e.id} value={e.id}>
                              {e.min} · {e.text}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </>
                )}
              </>
            ) : task === 'scenes' ? (
              scenes.length ? (
                scenes.map((scene) => (
                  <label key={scene.id}>
                    <input
                      type="checkbox"
                      checked={links.includes(scene.id)}
                      onChange={(e) =>
                        link(
                          e.target.checked
                            ? [...links, scene.id]
                            : links.filter((id) => id !== scene.id),
                        )
                      }
                    />{' '}
                    {scene.title}
                  </label>
                ))
              ) : (
                <p>No scenes in this campaign.</p>
              )
            ) : (
              <label>
                {task === 'complete'
                  ? 'Outcome for selected alternative'
                  : titles[task!]}
                <textarea
                  className="ui-control"
                  rows={4}
                  value={text}
                  onChange={(e) => write(e.target.value)}
                />
              </label>
            )}
          </fieldset>
        )}
        {modal && alert}
      </Dialog>
    </div>
  );
}
