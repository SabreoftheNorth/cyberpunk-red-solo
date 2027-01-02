import { useEffect, useState } from 'react';
import type { RollRecord } from '@application/gameplay/roll-history';
import { createQuery } from '@application/queries/query';
import type { BeatChart, ChartOwner } from '@domain/narrative/beat-charts';
import type {
  MissionDraft,
  SuggestionField,
} from '@domain/narrative/mission-builder';
import { useApplication } from '@presentation/providers/use-application';
import { Button } from '@presentation/components/ui';
import { Dialog } from '@presentation/components/overlays/Dialog';
import { Textarea } from '@presentation/components/forms';
import { outcome } from '../gameplay/history-display';
import { fields, unwrap, useSession, useBuilder } from './session';

type Target = { owner: ChartOwner; label: string; draft?: MissionDraft };
export function PrepareResult({ record }: { record: RollRecord }) {
  const [open, set] = useState(false);
  return (
    <>
      <Button size="sm" onClick={() => set(true)}>
        Use in preparation
      </Button>
      {open && <Destination record={record} close={() => set(false)} />}
    </>
  );
}

function Destination({
  record,
  close,
}: {
  record: RollRecord;
  close: () => void;
}) {
  const app = useApplication();
  const {
    preparationServices: { drafts, charts },
    ids,
  } = useBuilder();
  const scope = record.campaignId;
  const [targets, load] = useState<Target[]>();
  const [index, pick] = useState(0);
  const target = targets?.[index];
  const [chart, read] = useState<BeatChart | null>();
  const [beatId, choose] = useState('');
  const [field, select] = useState<SuggestionField>('notes');
  const [text, edit] = useState(record.suggestion ?? outcome(record));
  const [error, fail] = useState('');
  const [busy, lock] = useState(false);
  const [saved, done] = useState('');
  const [session, update] = useSession(target?.owner.id ?? '');
  const draft = target?.draft;
  const dirty = session.busy || !!Object.keys(session.changes).length;
  const base = '#/builder?campaign=' + (scope ?? '');
  useEffect(() => {
    let live = true;
    async function list() {
      const rows = unwrap(await drafts.list(scope));
      const missions = scope
        ? unwrap(
            await app.missionServices.queries.list.execute(
              createQuery('mission.list', { campaignId: scope }),
              app.executionContexts.create(),
            ),
          )
        : [];
      const options: Target[] = [];
      for (const { draft, receipt } of rows) {
        if (receipt) continue;
        const owner = { kind: 'draft' as const, id: draft.id };
        const name =
          (draft.details.title || 'Untitled mission') +
          ' · ' +
          new Date(draft.updatedAt).toLocaleString();
        options.push({ owner, label: 'Draft · ' + name, draft });
        if (!draft.target)
          options.push({ owner, label: 'Draft chart · ' + name });
      }
      for (const m of missions)
        options.push({
          owner: { kind: 'mission', id: m.id },
          label: 'Mission chart · ' + m.title,
        });
      if (live) load(options);
    }
    void list().catch((e) => {
      if (live) fail(String(e));
    });
    return () => {
      live = false;
    };
  }, [app, scope, drafts]);
  useEffect(() => {
    if (!target || target.draft) return;
    let live = true;
    void charts
      .get(scope, target.owner)
      .then((r) => {
        if (!live) return;
        const c = unwrap(r);
        read(c);
        const pending = c?.beats.filter((b) => b.status === 'pending');
        choose(
          pending?.find((b) => b.id === c?.currentId)?.id ??
            pending?.[0]?.id ??
            '',
        );
      })
      .catch((e) => {
        if (live) fail(String(e));
      });
    return () => {
      live = false;
    };
  }, [target, scope, charts]);
  const link =
    target?.owner.kind === 'mission'
      ? base + '&chart=' + target.owner.id
      : base + '&draft=' + target?.owner.id + (draft ? '' : '&chart=draft');
  const beat = chart?.beats.find(
    (b) => b.id === beatId && b.status === 'pending',
  );
  async function save() {
    if (busy || !target) return;
    lock(true);
    fail('');
    try {
      if (draft && !dirty) {
        const next = unwrap(
          await drafts.apply(
            draft,
            field,
            [record.id],
            text,
            draft.details[field],
          ),
        );
        update({ base: next, notice: fields[field] + ' saved to draft' });
      } else if (!draft && chart && beat) {
        unwrap(
          await charts.change(
            chart,
            {
              type: 'inspiration',
              id: beat.id,
              alternative: ids.generate('beat-alternative'),
              text,
              rollIds: [record.id],
            },
            app.executionContexts.create(),
          ),
        );
      } else return;
      done(link);
    } catch (e) {
      fail(String(e));
    } finally {
      lock(false);
    }
  }
  return (
    <Dialog
      open
      title="Use in preparation"
      onClose={() => {
        if (!busy) close();
      }}
    >
      {saved ? (
        <p role="status">
          {draft
            ? 'Draft updated.'
            : 'Alternative offered. Choose it in the chart when ready.'}{' '}
          <a href={saved}>Open {draft ? 'draft' : 'Beat Chart'} ↗</a>
        </p>
      ) : (
        <fieldset className="workspace-stack prepare-result" disabled={busy}>
          {error && <p role="alert">{error}</p>}
          {!targets && !error && 'Loading preparation…'}
          {targets && !target && (
            <a href={base}>Create a draft in Mission Builder ↗</a>
          )}
          {target && (
            <>
              <label>
                Destination
                <select
                  className="ui-control"
                  value={index}
                  onChange={(e) => {
                    pick(Number(e.target.value));
                    read(undefined);
                    choose('');
                    fail('');
                  }}
                >
                  {targets.map((t, i) => (
                    <option key={t.label + t.owner.id} value={i}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              {draft ? (
                <>
                  <label>
                    Draft field
                    <select
                      className="ui-control"
                      value={field}
                      onChange={(e) =>
                        select(e.target.value as SuggestionField)
                      }
                    >
                      {Object.entries(fields).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  {dirty && (
                    <p>
                      Save pending changes in the <a href={link}>draft</a>{' '}
                      first.
                    </p>
                  )}
                  {draft.details[field] && (
                    <p>Replace “{draft.details[field]}”</p>
                  )}
                </>
              ) : chart === undefined && !error ? (
                'Loading chart…'
              ) : beat ? (
                <label>
                  Beat position
                  <select
                    className="ui-control"
                    value={beatId}
                    onChange={(e) => choose(e.target.value)}
                  >
                    {chart?.beats.map(
                      (b, i) =>
                        b.status === 'pending' && (
                          <option key={b.id} value={b.id}>
                            {i + 1} · {b.placement.type}
                          </option>
                        ),
                    )}
                  </select>
                </label>
              ) : (
                <a href={link}>Open chart to prepare a pending Beat ↗</a>
              )}
              <Textarea
                label="Inspiration"
                value={text}
                onChange={(e) => edit(e.target.value)}
              />
              <Button
                variant="primary"
                disabled={!text.trim() || (draft ? dirty : !beat)}
                onClick={() => void save()}
              >
                {draft
                  ? draft.details[field]
                    ? 'Replace ' + fields[field]
                    : 'Use in draft'
                  : 'Offer alternative'}
              </Button>
            </>
          )}
        </fieldset>
      )}
    </Dialog>
  );
}
