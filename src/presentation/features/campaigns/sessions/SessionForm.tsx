import { useState } from 'react';
import type { FormEvent } from 'react';
import { SESSION_LIMITS } from '@domain/narrative/sessions';
import type { Session } from '@domain/narrative/sessions';
import type { Mission, MissionId } from '@domain/narrative/missions';
import type { Scene, SceneId } from '@domain/narrative/scenes';
import type { CampaignId } from '@domain/shared';
import type { SessionCommand } from '@application/commands/session.commands';
import type { ApplicationResult } from '@application/shared/application-result';
import { Button } from '@presentation/components/ui/index';
import { Input, Textarea } from '@presentation/components/forms/index';
interface Props {
  campaignId: CampaignId;
  session: Session | null;
  missions: readonly Mission[];
  scenes: readonly Scene[];
  sessions: readonly Session[];
  busy: boolean;
  execute: (command: SessionCommand) => Promise<ApplicationResult<Session>>;
  onSaved: () => void;
  onCancel: () => void;
}
export function SessionForm({
  campaignId,
  session,
  missions,
  scenes,
  sessions,
  busy,
  execute,
  onSaved,
  onCancel,
}: Props) {
  const [original] = useState(session);
  const [title, setTitle] = useState(session?.title ?? '');
  const [number, setNumber] = useState(
    String(
      session?.number ??
        Math.min(
          Number.MAX_SAFE_INTEGER,
          Math.max(0, ...sessions.map((s) => s.number)) + 1,
        ),
    ),
  );
  const [summary, setSummary] = useState(session?.summary ?? '');
  const [notes, setNotes] = useState(session?.notes ?? '');
  const [missionIds, setMissionIds] = useState<readonly MissionId[]>(
    session?.missionIds ?? [],
  );
  const [sceneIds, setSceneIds] = useState<readonly SceneId[]>(
    session?.sceneIds ?? [],
  );
  const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const n = Number(number);
    if (!Number.isSafeInteger(n) || n < 1) {
      setError('Session number must be a positive safe integer.');
      return;
    }
    const fields = { title, number: n, summary, notes, missionIds, sceneIds };
    const result = await execute(
      original
        ? {
            type: 'session.update',
            payload: {
              campaignId,
              sessionId: original.id,
              expectedRevision: original.revision,
              changes: fields,
            },
          }
        : { type: 'session.create', payload: { campaignId, input: fields } },
    );
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    onSaved();
  }
  return (
    <form className="workspace-stack" onSubmit={submit}>
      <h3>{original ? 'Edit session' : 'New session'}</h3>
      <fieldset disabled={busy} className="campaign-form-fields">
        <Input
          label="Session title"
          required
          maxLength={SESSION_LIMITS.title}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Input
          label="Session number"
          type="number"
          required
          min={1}
          max={SESSION_LIMITS.maxNumber}
          step={1}
          value={number}
          onChange={(e) => setNumber(e.target.value)}
        />
        <Textarea
          label="Summary"
          rows={4}
          maxLength={SESSION_LIMITS.summary}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
        <Textarea
          label="Notes"
          rows={4}
          maxLength={SESSION_LIMITS.notes}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <fieldset>
          <legend>Linked missions</legend>
          {missions.length === 0 && <p>No missions available.</p>}
          {missions.map((m) => (
            <div key={m.id}>
              <label>
                <input
                  type="checkbox"
                  checked={missionIds.includes(m.id)}
                  onChange={(e) =>
                    setMissionIds((old) =>
                      e.target.checked
                        ? [...old, m.id]
                        : old.filter((id) => id !== m.id),
                    )
                  }
                />
                {m.title}
              </label>
            </div>
          ))}
        </fieldset>
        <fieldset>
          <legend>Linked scenes</legend>
          {scenes.length === 0 && <p>No scenes available.</p>}
          {scenes.map((s) => (
            <div key={s.id}>
              <label>
                <input
                  type="checkbox"
                  checked={sceneIds.includes(s.id)}
                  onChange={(e) =>
                    setSceneIds((old) =>
                      e.target.checked
                        ? [...old, s.id]
                        : old.filter((id) => id !== s.id),
                    )
                  }
                />
                {s.title}
              </label>
            </div>
          ))}
        </fieldset>
      </fieldset>
      {error && (
        <p role="alert" className="campaign-error">
          {error}
        </p>
      )}
      <div className="campaign-actions">
        <Button disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={busy}>
          {original ? 'Save session' : 'Create session'}
        </Button>
      </div>
    </form>
  );
}
