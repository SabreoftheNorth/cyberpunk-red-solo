import { kindLabels, outcome } from './history-display';
import { History } from 'lucide-react';
import { interpretationOf } from '@application/gameplay/roll-history';
import type { RollRecord } from '@application/gameplay/roll-history';
import type { ReactNode } from 'react';
import { useApplication } from '@presentation/providers/use-application';
import { Button, Panel } from '@presentation/components/ui';
import { Textarea } from '@presentation/components/forms';
import type { RollWorkspace } from './use-roll-workspace';
import { useTool } from './gameplay-session';
import type { NoteDraft } from './gameplay-session';

export function Interpretation({
  record,
  workspace,
}: {
  record: RollRecord;
  workspace: RollWorkspace;
}) {
  const { gameplay } = useApplication();
  const { draft, read, update } = useTool('history');
  const { reload } = workspace;
  const saved = interpretationOf(record);
  const note = draft.notes.get(record.id);
  const text = note?.text ?? saved;
  const busy = note?.saving ?? false;
  const conflict = note && note.baseline !== saved && text !== saved;
  function edit(next: NoteDraft | undefined) {
    update((s) => {
      const notes = new Map(s.notes);
      if (next) notes.set(record.id, next);
      else notes.delete(record.id);
      return { notes, savedNote: null };
    });
  }
  async function save() {
    if (!gameplay || !note || read().notes.get(record.id)?.saving || conflict)
      return;
    edit({ ...note, saving: true, message: '' });
    try {
      const result = await gameplay.interpret(
        record.id,
        record.campaignId,
        text,
        note.baseline,
      );
      if (!result.ok) {
        if (result.error.code === 'CONFLICT') reload();
        throw Error(result.error.message);
      }
      edit(undefined);
      update({ savedNote: record.id });
      reload();
    } catch (e) {
      edit({
        ...note,
        saving: false,
        message: e instanceof Error ? e.message : 'Save failed.',
      });
    }
  }
  return (
    <div className="note-editor">
      <Textarea
        placeholder="What does this mean for the story?"
        label="Narrative interpretation"
        value={text}
        maxLength={10000}
        disabled={busy}
        onChange={(e) =>
          edit({
            text: e.target.value,
            baseline: note?.baseline ?? saved,
            saving: false,
            message: '',
          })
        }
      />
      {conflict && (
        <div role="alert">
          <p>The saved interpretation changed. Your draft is still here.</p>
          <pre>Saved text: {saved || '(empty)'}</pre>
          <Button
            onClick={() => edit({ ...note, baseline: saved, message: '' })}
          >
            Keep editing my draft against this version
          </Button>
          <Button onClick={() => edit(undefined)}>
            Discard my draft and use saved text
          </Button>
        </div>
      )}
      <div className="note-actions">
        {['open', 'closed', 'table'].includes(record.kind) && (
          <div>
            {(['Kept', 'Passed'] as const).map((choice) => (
              <Button
                key={choice}
                size="sm"
                aria-pressed={draft.choices.get(record.id) === choice}
                onClick={() =>
                  update((s) => {
                    const choices = new Map(s.choices);
                    if (choices.get(record.id) === choice)
                      choices.delete(record.id);
                    else choices.set(record.id, choice);
                    return { choices };
                  })
                }
              >
                {choice === 'Kept' ? 'Keep' : 'Pass'}
              </Button>
            ))}{' '}
            <small>This session only</small>
          </div>
        )}
        <Button
          size="sm"
          disabled={busy || text === saved || !!conflict}
          onClick={() => void save()}
        >
          Save interpretation
        </Button>
      </div>
      <p role="status">
        {note?.message ?? (draft.savedNote === record.id ? 'Saved.' : '')}
      </p>
    </div>
  );
}

export function RollHistory({
  workspace,
  full = false,
  inline = false,
  include,
  summary,
  render,
}: {
  workspace: RollWorkspace;
  full?: boolean;
  inline?: boolean;
  include: (record: RollRecord) => boolean;
  summary: (record: RollRecord) => string;
  render: (record: RollRecord) => ReactNode;
}) {
  const { history } = workspace;
  const { draft } = useTool('history');
  const rows = history?.records.filter(include) ?? [];
  const styled = inline || full;
  return (
    <Panel
      className={styled ? 'history-list' : ''}
      heading={inline ? 'Recent rolls' : 'Roll history'}
      headingIcon={styled ? <History size={17} /> : undefined}
      actions={inline ? <a href="#/history">View history →</a> : undefined}
    >
      {!history ? (
        <p role="status">Loading history…</p>
      ) : history.error ? (
        <>
          <p role="alert">{history.error}</p>
          <Button onClick={workspace.reload}>Retry history</Button>
        </>
      ) : !rows.length ? (
        <p role="status" className="workspace-muted">
          {full && history.records.length
            ? 'No matching rolls.'
            : 'No rolls yet in this history.'}
        </p>
      ) : (
        (inline ? rows.slice(0, 5) : rows).map((r) => {
          const latest = inline && workspace.draft.latest?.id === r.id;
          return (
            <details
              className={styled ? 'history-row' : ''}
              key={r.id}
              open={
                (!latest &&
                  (draft.notes.has(r.id) || draft.savedNote === r.id)) ||
                undefined
              }
            >
              <summary>
                {styled ? (
                  <span className="history-line">
                    <time dateTime={r.occurredAt} title={r.occurredAt}>
                      {new Date(r.occurredAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </time>
                    <small>{kindLabels[r.kind]}</small>
                    <span>
                      {summary(r)}
                      {inline
                        ? ' · ' + new Date(r.occurredAt).toLocaleDateString()
                        : ''}
                    </span>
                    <small>
                      {draft.choices.get(r.id) ??
                        (interpretationOf(r) ? 'Note' : '')}
                    </small>
                    <strong>{outcome(r)}</strong>
                  </span>
                ) : (
                  <>
                    {summary(r)} · {r.occurredAt}
                  </>
                )}
              </summary>
              {(!styled || !latest) && (
                <div className={styled ? 'history-detail' : ''}>
                  {styled && <small>{r.occurredAt}</small>}
                  {render(r)}
                  <Interpretation record={r} workspace={workspace} />
                </div>
              )}
              {latest && (
                <p>
                  See the latest result above for details and interpretation.
                </p>
              )}
            </details>
          );
        })
      )}
    </Panel>
  );
}

export function SelectionStatus({ workspace }: { workspace: RollWorkspace }) {
  return (
    <Panel heading="Roll configuration">
      <p role="status">{workspace.blocked}</p>
      {workspace.canRetrySelection && (
        <Button onClick={() => void workspace.refreshSelection()}>
          Retry selection
        </Button>
      )}
    </Panel>
  );
}
