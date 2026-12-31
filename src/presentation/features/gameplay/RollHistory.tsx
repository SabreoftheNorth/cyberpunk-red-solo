import { interpretationOf } from '@application/gameplay/roll-history';
import type { RollRecord } from '@application/gameplay/roll-history';
import type { ReactNode } from 'react';
import { useApplication } from '@presentation/providers/use-application';
import { Button, Panel } from '@presentation/components/ui';
import { Textarea } from '@presentation/components/forms';
import type { RollWorkspace } from './use-roll-workspace';
import type { NoteDraft } from './gameplay-session';

function Interpretation({
  record,
  workspace,
}: {
  record: RollRecord;
  workspace: RollWorkspace;
}) {
  const { gameplay } = useApplication();
  const { draft, read, update, reload } = workspace;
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
    <div>
      <Textarea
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
      <Button
        disabled={busy || text === saved || !!conflict}
        onClick={() => void save()}
      >
        Save interpretation
      </Button>
      <p role="status">
        {note?.message ?? (draft.savedNote === record.id ? 'Saved.' : '')}
      </p>
    </div>
  );
}

export function RollHistory({
  workspace,
  include,
  summary,
  render,
}: {
  workspace: RollWorkspace;
  include: (record: RollRecord) => boolean;
  summary: (record: RollRecord) => string;
  render: (record: RollRecord) => ReactNode;
}) {
  const { history } = workspace;
  return (
    <Panel heading="Roll history">
      {!history ? (
        <p role="status">Loading history…</p>
      ) : history.error ? (
        <>
          <p role="alert">{history.error}</p>
          <Button onClick={workspace.reload}>Retry history</Button>
        </>
      ) : (
        history.records.filter(include).map((r) => (
          <details
            key={r.id}
            open={
              workspace.draft.notes.has(r.id) ||
              workspace.draft.savedNote === r.id ||
              undefined
            }
          >
            <summary>
              {summary(r)} · {r.occurredAt}
            </summary>
            {render(r)}
            <Interpretation record={r} workspace={workspace} />
          </details>
        ))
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
