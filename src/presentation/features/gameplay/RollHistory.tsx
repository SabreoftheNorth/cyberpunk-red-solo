import { PrepareResult } from '../builder/PrepareResult';
import { useState } from 'react';
import type { Disposition } from '@application/gameplay/roll-history';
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

interface EditorProps {
  record: RollRecord;
  workspace: RollWorkspace;
}
export function Interpretation(props: EditorProps) {
  const { record } = props;
  const { preparationServices } = useApplication();
  const { draft } = useTool('history');
  const reviewable = ['open', 'closed', 'table'].includes(record.kind);
  return (
    <>
      <TextEditor {...props} reviewable={reviewable} />
      {reviewable &&
        preparationServices &&
        (!record.campaignId ||
          props.workspace.selectedCampaign?.status !== 'archived') &&
        props.workspace.campaignId === record.campaignId && (
          <PrepareResult key={record.id} record={record} />
        )}
      {reviewable && (
        <details
          open={
            draft.suggestions.has(record.id) || !!record.suggestion || undefined
          }
        >
          <summary>
            {record.suggestion
              ? 'Player-modified suggestion'
              : 'Modify suggestion'}
          </summary>
          <TextEditor {...props} suggestion />
        </details>
      )}
    </>
  );
}
function DispositionButtons({ record, workspace }: EditorProps) {
  const { gameplay } = useApplication();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  async function toggle(choice: Disposition) {
    if (!gameplay || saving) return;
    setSaving(true);
    setError('');
    try {
      const result = await gameplay.review(record.id, record.campaignId, {
        field: 'disposition',
        expected: record.disposition ?? null,
        value: record.disposition === choice ? null : choice,
      });
      if (!result.ok) {
        if (result.error.code === 'CONFLICT') workspace.refreshEdits();
        throw Error(result.error.message);
      }
      workspace.refreshEdits();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save disposition.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <div>
      {(['Kept', 'Passed'] as const).map((choice) => (
        <Button
          key={choice}
          size="sm"
          disabled={saving}
          aria-pressed={record.disposition === choice}
          onClick={() => void toggle(choice)}
        >
          {choice === 'Kept' ? 'Keep' : 'Pass'}
        </Button>
      ))}
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
function TextEditor({
  record,
  workspace,
  suggestion = false,
  reviewable = false,
}: EditorProps & { suggestion?: boolean; reviewable?: boolean }) {
  const field = suggestion ? 'suggestions' : 'notes';
  const { gameplay } = useApplication();
  const { draft, read, update } = useTool('history');
  const { refreshEdits: reload } = workspace;
  const saved = suggestion
    ? (record.suggestion ?? '')
    : interpretationOf(record);
  const note = draft[field].get(record.id);
  const text = note?.text ?? saved;
  const busy = note?.saving ?? false;
  const conflict = note && note.baseline !== saved && text !== saved;
  function edit(next: NoteDraft | undefined) {
    update((s) => {
      const notes = new Map(s[field]);
      if (next) notes.set(record.id, next);
      else notes.delete(record.id);
      return { [field]: notes, savedNote: null };
    });
  }
  async function save() {
    if (!gameplay || !note || read()[field].get(record.id)?.saving || conflict)
      return;
    edit({ ...note, saving: true, message: '' });
    try {
      const result = suggestion
        ? await gameplay.review(record.id, record.campaignId, {
            field: 'suggestion',
            value: text,
            expected: note.baseline,
          })
        : await gameplay.interpret(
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
      update({ savedNote: record.id, savedField: field });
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
        placeholder={
          suggestion
            ? 'Your version of the suggestion'
            : 'What does this mean for the story?'
        }
        label={suggestion ? 'Modified suggestion' : 'Narrative interpretation'}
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
          <p>
            The saved {suggestion ? 'suggestion' : 'interpretation'} changed.
            Your draft is still here.
          </p>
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
        {reviewable && (
          <DispositionButtons
            key={record.id}
            record={record}
            workspace={workspace}
          />
        )}
        <Button
          size="sm"
          disabled={busy || text === saved || !!conflict}
          onClick={() => void save()}
        >
          {suggestion ? 'Save suggestion' : 'Save interpretation'}
        </Button>
      </div>
      <p role="status">
        {note?.message ??
          (draft.savedNote === record.id && draft.savedField === field
            ? 'Saved.'
            : '')}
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
      actions={
        inline ? (
          <a
            href={workspace.standalone ? '#/history?standalone=1' : '#/history'}
          >
            View history →
          </a>
        ) : undefined
      }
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
                  (draft.notes.has(r.id) ||
                    draft.suggestions.has(r.id) ||
                    draft.savedNote === r.id)) ||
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
                      {r.disposition ?? (interpretationOf(r) ? 'Note' : '')}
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
