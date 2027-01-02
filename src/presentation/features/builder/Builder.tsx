import { ChartWorkspace } from './ChartWorkspace';
import { createQuery } from '@application/queries/query';
import { useNavigate } from 'react-router-dom';
import { useBuilder } from './session';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FilePlus2, FolderOpen, Save } from 'lucide-react';
import { Button, SectionHeading } from '@presentation/components/ui';
import { Dialog } from '@presentation/components/overlays/Dialog';
import { useApplication } from '@presentation/providers/use-application';
import { useWorkspaceStore } from '@presentation/stores/workspace-store';
import { useCampaignWorkspace } from '../campaigns/workspace/use-campaign-workspace';
import { rosterPath } from '../campaigns/rosters';
import { Brief } from './Brief';
import { Generator, Evidence } from './Generator';
import { fields, unwrap, useSession } from './session';
import type { Campaign } from '@domain/campaign';
import type { Mission } from '@domain/narrative/missions';
import type { Chapter } from '@domain/narrative/chapters';
import type {
  DraftDetails,
  MissionDraft,
} from '@domain/narrative/mission-builder';
import type { Acceptance, DraftRecord, Scope } from '@application/preparation';
import type { ExecutionContext } from '@application/shared/execution-context';
import './builder.css';

function path(c: Scope, d?: MissionDraft) {
  return '/builder?campaign=' + (c ?? '') + (d ? '&draft=' + d.id : '');
}
export default function Builder() {
  const workspace = useCampaignWorkspace();
  const [params] = useSearchParams();
  const scope = params.get('campaign');
  const c = workspace.campaigns.find((x) => x.id === scope);
  if (workspace.loading) return <p>Opening workspace…</p>;
  if (scope && !c)
    return (
      <p role="alert">
        Campaign unavailable. <Link to="/builder">Standalone drafts</Link>
      </p>
    );
  return (
    <Library
      key={(scope || 'standalone') + (params.get('chart') ?? '')}
      campaign={c}
      draftId={params.get('draft')}
    />
  );
}
interface LibraryData {
  rows: readonly DraftRecord[];
  missions: readonly Mission[];
  chapters: readonly Chapter[];
}
function Library({
  campaign,
  draftId,
}: {
  campaign: Campaign | undefined;
  draftId: string | null;
}) {
  const app = useApplication();
  const [params] = useSearchParams();
  const { campaigns } = useCampaignWorkspace();
  const scope = campaign?.id ?? null;
  const archived = campaign?.status === 'archived';
  const [data, load] = useState<LibraryData>();
  const [error, fail] = useState('');
  const [busy, lock] = useState(false);
  const [tick, refresh] = useState(0);
  const [mission, pick] = useState(params.get('prepare') ?? '');
  const beats = params.has('beats') && !scope;
  const navigate = useNavigate();
  const { preparationServices } = useBuilder();
  useEffect(() => {
    let live = true;
    async function read() {
      const [rows, missions, chapters] = await Promise.all([
        preparationServices.drafts.list(scope),
        scope
          ? app.missionServices.queries.list.execute(
              createQuery('mission.list', { campaignId: scope }),
              app.executionContexts.create(),
            )
          : null,
        scope
          ? app.chapterServices.queries.list.execute(
              createQuery('chapter.list', { campaignId: scope }),
              app.executionContexts.create(),
            )
          : null,
      ]);
      const payload = {
        rows: unwrap(rows),
        missions: missions ? unwrap(missions) : [],
        chapters: chapters ? unwrap(chapters) : [],
      };
      if (live) {
        load(payload);
        fail('');
      }
    }
    void read().catch((e) => {
      if (live) fail(String(e));
    });
    return () => {
      live = false;
    };
  }, [app, preparationServices, scope, tick, draftId]);
  const active = data?.rows.find((x) => x.draft.id === draftId);
  function create() {
    if (mission && !data?.missions.some((m) => m.id === mission)) {
      fail(
        'Mission unavailable in this campaign. Choose another starting point.',
      );
      return;
    }
    lock(true);
    void preparationServices.drafts
      .create(scope, data?.missions.find((m) => m.id === mission)?.id)
      .then((r) => {
        if (!r.ok) {
          fail(r.error.message);
          return;
        }
        navigate(path(scope, r.value) + (beats ? '&chart=draft' : ''));
        pick('');
        refresh((v) => v + 1);
      })
      .catch((e) => fail(String(e)))
      .finally(() => lock(false));
  }
  if (params.has('chart')) {
    if (error)
      return (
        <p role="alert">
          {error} <Button onClick={() => refresh((v) => v + 1)}>Retry</Button>
        </p>
      );
    if (!data) return <p>Loading chart…</p>;
    const mission = data.missions.find((m) => m.id === params.get('chart'));
    const draft = params.get('chart') === 'draft' ? active?.draft : null;
    const owner = mission
      ? { kind: 'mission' as const, id: mission.id }
      : draft && !active?.receipt
        ? { kind: 'draft' as const, id: draft.id }
        : null;
    if (!owner)
      return (
        <p role="alert">
          Chart owner unavailable. <Link to={path(scope)}>Draft library</Link>
        </p>
      );
    return (
      <ChartWorkspace
        key={owner.kind + owner.id}
        owner={owner}
        scope={scope}
        title={mission?.title || draft?.details.title || 'Untitled mission'}
        archived={archived}
        back={path(scope, draft ?? undefined)}
      />
    );
  }
  if (active && data)
    return (
      <Editor
        key={active.draft.id}
        row={active}
        campaign={campaign}
        data={data}
      />
    );
  return (
    <div className="workspace-page mb">
      <SectionHeading
        title={beats ? 'Standalone Beat Charts' : 'Mission Builder'}
        eyebrow="Preparation / Draft library"
        actions={
          <label>
            Workspace
            <select
              className="ui-control"
              value={scope ?? ''}
              onChange={(e) => {
                navigate(
                  path(
                    campaigns.find((c) => c.id === e.target.value)?.id ?? null,
                  ),
                );
              }}
            >
              <option value="">Standalone</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        }
      />
      {error && (
        <p role="alert">
          {error} <Button onClick={() => refresh((v) => v + 1)}>Retry</Button>
        </p>
      )}
      {!data && !error && <p>Loading drafts…</p>}
      {data && (
        <>
          <section className="mb-launch">
            <span className="ui-eyebrow">
              {campaign?.name ?? 'Standalone'} /{' '}
              {archived ? 'Archived' : 'Mission prep'}
            </span>
            <h2>
              {archived
                ? 'Read-only archive'
                : beats
                  ? 'Prepare a Beat Chart'
                  : 'Build the next job'}
            </h2>
            {!archived && (
              <>
                <p>
                  {beats
                    ? 'Each chart belongs to a draft. Choose an existing draft or start with an untitled one.'
                    : 'Start with a blank brief or discover the job one detail at a time.'}
                </p>
                <div className="mb-line">
                  {!!data.missions.length && (
                    <select
                      className="ui-control"
                      aria-label="Starting mission"
                      value={mission}
                      onChange={(e) => pick(e.target.value)}
                    >
                      <option value="">New mission</option>
                      {data.missions.map((m) => (
                        <option key={m.id} value={m.id}>
                          Edit · {m.title}
                        </option>
                      ))}
                    </select>
                  )}
                  <Button
                    variant="primary"
                    leadingIcon={<FilePlus2 size={17} />}
                    disabled={busy || !!error}
                    onClick={create}
                  >
                    {mission
                      ? 'Prepare changes'
                      : beats
                        ? 'New chart draft'
                        : 'New draft'}
                  </Button>
                </div>
              </>
            )}
          </section>
          {!!data.missions.length && (
            <details>
              <summary>Mission Beat Charts · {data.missions.length}</summary>
              {data.missions.map((m) => (
                <Link
                  className="mb-row"
                  key={m.id}
                  to={path(scope) + '&chart=' + m.id}
                >
                  <strong>{m.title}</strong>Beat Chart ↗
                </Link>
              ))}
            </details>
          )}
          {mission && data.missions.some((m) => m.id === mission) && (
            <Link className="mb-row" to={path(scope) + '&chart=' + mission}>
              Open mission Beat Chart ↗
            </Link>
          )}
          <h2>Saved drafts / {data.rows.length}</h2>
          {[...data.rows]
            .sort((a, b) => b.draft.updatedAt.localeCompare(a.draft.updatedAt))
            .map(({ draft, receipt }) => (
              <Link
                className="mb-row"
                key={draft.id}
                to={path(scope, draft) + (beats ? '&chart=draft' : '')}
              >
                <strong>{draft.details.title || 'Untitled mission'}</strong>
                <span>{new Date(draft.updatedAt).toLocaleString()}</span>
                <b>
                  {receipt
                    ? 'Accepted'
                    : draft.target
                      ? 'Mission edit'
                      : 'Resume'}{' '}
                  ↗
                </b>
              </Link>
            ))}
        </>
      )}
    </div>
  );
}
type Review = {
  request: Acceptance;
  context: ExecutionContext;
  before: Partial<DraftDetails> | undefined;
};
function Editor({
  row,
  campaign,
  data,
}: {
  row: DraftRecord;
  campaign: Campaign | undefined;
  data: LibraryData;
}) {
  const app = useApplication();
  const { drafts, charts, accept } = useBuilder().preparationServices;
  const { campaigns } = useCampaignWorkspace();
  const [s, set] = useSession(row.draft.id);
  const [review, show] = useState<Review>();
  const [destination, pick] = useState('');
  const [copied, copy] = useState<MissionDraft>();
  const [receipt, finish] = useState(row.receipt);
  const accepted = receipt ?? row.receipt;
  const [replace, confirm] = useState(false);
  const [reload, reset] = useState(false);
  const draft =
    s.base &&
    !row.receipt &&
    (Object.keys(s.changes).length || s.base.revision >= row.draft.revision)
      ? s.base
      : row.draft;
  const scope = draft.campaignId;
  const dirty = !!Object.keys(s.changes).length;
  const d = accepted ? draft.details : { ...draft.details, ...s.changes };
  const locked = !!accepted || campaign?.status === 'archived';
  const ctx = () => app.executionContexts.create();
  const owner = { kind: 'draft', id: draft.id } as const;
  useEffect(() => {
    if (!dirty && !s.pending && !s.modifying) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, s.pending, s.modifying]);
  function run(work: () => Promise<void>) {
    if (s.busy) return;
    set({ busy: true, error: '', notice: '' });
    void work()
      .catch((e) => set({ error: e instanceof Error ? e.message : String(e) }))
      .finally(() => set({ busy: false }));
  }
  async function save() {
    if (!dirty) return draft;
    const next = unwrap(
      await drafts.change(draft, { type: 'edit', changes: s.changes }),
    );
    set({ base: next, changes: {}, notice: 'Draft saved' });
    return next;
  }
  function apply() {
    confirm(false);
    run(async () => {
      if (!s.result) return;
      const base = await save();
      const next = unwrap(
        await drafts.apply(
          base,
          s.field,
          [...(s.parent ? [s.parent.id] : []), s.result.id],
          s.result.suggestion ?? s.text,
          d[s.field],
        ),
      );
      set({ base: next, notice: fields[s.field] + ' saved to draft' });
    });
  }
  function startReview() {
    run(async () => {
      if (!scope) return;
      if (!d.title.trim() || !d.category)
        throw Error(
          'Enter a title and choose a category on Brief before review.',
        );
      const chart = unwrap(await charts.get(scope, owner));
      let before: Partial<DraftDetails> | undefined;
      if (draft.target) {
        const m = unwrap(
          await app.missionServices.queries.get.execute(
            createQuery('mission.get', {
              campaignId: scope,
              missionId: draft.target.missionId,
            }),
            ctx(),
          ),
        );
        if (m.revision !== draft.target.baseRevision)
          throw Error(
            'Mission changed. Start a new edit from the library to review the latest version.',
          );
        const p = unwrap(await drafts.preparation(scope, m.id));
        before = {
          title: m.title,
          summary: m.description,
          notes: m.notes,
          category: m.category,
          chapterId: m.chapterId ?? null,
          ...p?.details,
        };
      }
      show({
        context: ctx(),
        request: {
          id: draft.id,
          campaignId: scope,
          revision: draft.revision,
          chart: chart ? { id: chart.id, revision: chart.revision } : null,
          objectives: [],
        },
        before,
      });
    });
  }
  const error = s.error && <p role="alert">{s.error}</p>;
  return (
    <div className="workspace-page mb">
      <div className="mb-bar">
        <div>
          <span className="ui-eyebrow">
            {campaign?.name ?? 'Standalone'} /{' '}
            {draft.target ? 'Edit mission' : draft.origin}
          </span>
          <h1>Mission Builder</h1>
        </div>
        <div className="mb-line">
          <Link className="mb-line" to={path(scope)}>
            <FolderOpen size={16} />
            Draft library
          </Link>
          <Link
            to={
              accepted || draft.target
                ? path(scope) +
                  '&chart=' +
                  (accepted ?? draft.target)?.missionId
                : path(scope, draft) + '&chart=draft'
            }
          >
            {draft.target ? 'Mission Beat Chart ↗' : 'Beat Chart ↗'}
          </Link>
          {!locked && (
            <>
              <Button
                onClick={() => reset(true)}
                disabled={s.busy}
                size="sm"
                variant="ghost"
              >
                Reload
              </Button>
              <Button
                leadingIcon={<Save size={16} />}
                disabled={s.busy || !dirty}
                onClick={() =>
                  run(async () => {
                    await save();
                  })
                }
              >
                Save draft
              </Button>
              {scope ? (
                <Button
                  disabled={s.busy || dirty || !!s.pending || s.modifying}
                  variant="primary"
                  onClick={startReview}
                >
                  Review mission
                </Button>
              ) : (
                <Button
                  disabled={dirty || s.busy || !!s.pending || s.modifying}
                  variant="primary"
                  onClick={() => pick('choose')}
                >
                  Copy to campaign
                </Button>
              )}
            </>
          )}
        </div>
      </div>
      <div className="mb-status" role="status">
        {accepted
          ? 'Accepted'
          : locked
            ? 'Archived · Read only'
            : s.busy
              ? 'Working…'
              : dirty
                ? 'Unsaved changes · Save before review or copy'
                : s.notice || 'Saved · Revision ' + draft.revision}
        {accepted && scope && (
          <Link to={rosterPath(scope, 'missions', accepted.missionId)}>
            View mission ↗
          </Link>
        )}
        {copied && (
          <Link to={path(copied.campaignId, copied)}>Open campaign copy ↗</Link>
        )}
      </div>
      {!review && !destination && error}
      {!locked && (
        <a
          className="mb-jump"
          href="#inspiration"
          onClick={(e) => {
            e.preventDefault();
            document
              .querySelector<HTMLSelectElement>('.mb-generator select')
              ?.focus();
          }}
        >
          Jump to inspiration ↓
        </a>
      )}
      <div className="mb-grid">
        <div>
          <fieldset disabled={s.busy}>
            <Brief
              locked={locked}
              data={d}
              chapters={data.chapters}
              edit={(changes) =>
                set((latest) => ({
                  base: draft,
                  changes: { ...latest.changes, ...changes },
                  error: '',
                  notice: '',
                }))
              }
            />
          </fieldset>
          {!!draft.suggestions.length && (
            <details>
              <summary>
                Generation evidence · {draft.suggestions.length}
              </summary>
              {draft.suggestions.map((x) => (
                <div key={x.id}>
                  <strong>
                    {fields[x.field]} · {x.decision} · {x.text}
                  </strong>
                  {x.evidence.map((r) => (
                    <Evidence key={r.id} r={r} />
                  ))}
                </div>
              ))}
            </details>
          )}
        </div>
        {!locked && (
          <fieldset disabled={s.busy}>
            <Generator
              draft={draft}
              s={s}
              set={set}
              run={run}
              useResult={() => (d[s.field] || dirty ? confirm(true) : apply())}
            />
          </fieldset>
        )}
      </div>
      <Dialog
        title="Update draft"
        open={replace}
        onClose={() => confirm(false)}
        footer={
          <Button variant="primary" onClick={apply}>
            Save and apply
          </Button>
        }
      >
        Save current edits and update {fields[s.field]}?
        {d[s.field] && <p>Replace “{d[s.field]}”</p>}
        <p>With “{s.text}”</p>
      </Dialog>
      <Dialog
        title="Reload draft"
        open={reload}
        onClose={() => reset(false)}
        footer={
          <Button
            onClick={() => {
              reset(false);
              run(async () => {
                const latest = unwrap(await drafts.get(scope, draft.id));
                set({ base: latest.draft, changes: {}, notice: 'Reloaded' });
                finish(latest.receipt);
              });
            }}
          >
            Reload saved version
          </Button>
        }
      >
        Discard unsaved brief edits and load the stored revision?
      </Dialog>
      <Dialog
        title="Copy standalone draft"
        open={!!destination}
        onClose={() => pick('')}
        footer={
          <Button
            disabled={s.busy || destination === 'choose'}
            onClick={() =>
              run(async () => {
                const c = campaigns.find((x) => x.id === destination);
                if (!c) return;
                const chart = unwrap(await charts.get(null, owner));
                copy(
                  unwrap(
                    await drafts.copyStandalone(draft, chart, c.id, ctx()),
                  ),
                );
                pick('');
                set({ notice: 'Copied to ' + c.name });
              })
            }
          >
            Create campaign copy
          </Button>
        }
      >
        <p>
          The standalone draft stays here. Review the copy separately before
          accepting a mission.
        </p>
        <select
          className="ui-control"
          aria-label="Destination campaign"
          value={destination}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="choose">Choose campaign</option>
          {campaigns
            .filter((c) => c.status !== 'archived')
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
        <Link to="/campaigns">Manage campaigns</Link>
        {destination && error}
      </Dialog>
      <Dialog
        title={draft.target ? 'Review mission changes' : 'Review mission'}
        open={!!review}
        onClose={() => {
          if (!s.busy) show(undefined);
        }}
        footer={
          <>
            <Button disabled={s.busy} onClick={() => show(undefined)}>
              Back to draft
            </Button>
            <Button
              variant="primary"
              disabled={s.busy}
              onClick={() =>
                review &&
                run(async () => {
                  const receipt = unwrap(
                    await accept(review.request, review.context),
                  );
                  finish(receipt);
                  show(undefined);
                  useWorkspaceStore.getState().refreshContext();
                })
              }
            >
              {draft.target ? 'Apply changes' : 'Accept mission'}
            </Button>
          </>
        }
      >
        {review && (
          <div className="mb-review">
            <span className="ui-eyebrow">
              {campaign?.name} /{' '}
              {draft.target ? 'Update existing' : 'New · Planned'}
            </span>
            <h2>{d.title}</h2>
            {Object.entries({
              ...fields,
              category: 'Category',
              difficulty: 'Difficulty',
              ebPerPerson: 'eb / person',
              chapterId: 'Chapter',
            }).map(([key, label]) => {
              const k = key as keyof DraftDetails;
              const format = (v: unknown) =>
                k === 'chapterId'
                  ? data.chapters.find((c) => c.id === v)?.title
                  : v;
              const old = format(review.before?.[k]),
                value = format(d[k]);
              if (k === 'title' && (!old || old === value)) return null;
              if (!old && old !== 0 && !value && value !== 0) return null;
              return (
                <p key={k}>
                  <b>{label}</b>{' '}
                  {review.before && old !== value && (
                    <del>{String(old ?? 'Unset')}</del>
                  )}{' '}
                  {String(value === 0 ? 0 : value || 'Unset')}
                </p>
              );
            })}
            {review.request.chart && (
              <p>The draft Beat Chart will transfer to this mission.</p>
            )}
            {(d.references.length > 0 ||
              !!review.before?.references?.length) && (
              <h3>Mission references</h3>
            )}
            {review.before?.references
              ?.filter((old) => !d.references.some((r) => r.id === old.id))
              .map((old) => (
                <p key={old.id}>
                  Remove{' '}
                  <del>
                    {old.kind} · {old.name} {old.notes}
                  </del>
                </p>
              ))}
            {d.references.map((r) => {
              const old = review.before?.references?.find(
                (ref) => ref.id === r.id,
              );
              return (
                <p key={r.id}>
                  {old &&
                    (old.kind !== r.kind ||
                      old.name !== r.name ||
                      old.notes !== r.notes) && (
                      <>
                        <del>
                          {old.kind} · {old.name} {old.notes}
                        </del>{' '}
                      </>
                    )}
                  <b>{r.kind}</b> {r.name} {r.notes}
                </p>
              );
            })}
            {d.objectives.length > 0 && <h3>Choose objectives to create</h3>}
            {d.objectives.map((o) => (
              <label key={o.id}>
                <input
                  type="checkbox"
                  disabled={s.busy}
                  checked={review.request.objectives.includes(o.id)}
                  onChange={(e) =>
                    show({
                      ...review,
                      request: {
                        ...review.request,
                        objectives: e.target.checked
                          ? [...review.request.objectives, o.id]
                          : review.request.objectives.filter((i) => i !== o.id),
                      },
                    })
                  }
                />{' '}
                {o.title} {o.required ? '· Required' : ''} {o.description}
              </label>
            ))}
            <p>Existing objectives and session progress stay unchanged.</p>
            {error}
          </div>
        )}
      </Dialog>
    </div>
  );
}
