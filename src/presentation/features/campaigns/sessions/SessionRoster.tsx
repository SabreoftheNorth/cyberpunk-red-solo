import { useCallback, useEffect, useRef, useState } from 'react';

import type { Campaign } from '@domain/campaign';

import type { Session, SessionStatus } from '@domain/narrative/sessions';
import type { Scene } from '@domain/narrative/scenes';
import type { Mission } from '@domain/narrative/missions';

import type { SessionCommand } from '@application/commands/session.commands';

import type { ApplicationResult } from '@application/shared/application-result';

import { applicationFailure } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { createQuery } from '@application/queries/query';

import { Button } from '@presentation/components/ui/index';

import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@presentation/components/feedback/index';

import { useApplication } from '@presentation/providers/use-application';

import { SessionCard } from './SessionCard';
import { SESSION_STATUS_ACTIONS } from './session-ui.constants';

import { SessionForm } from './SessionForm';

type EditorState =
  | { readonly mode: 'create' }
  | {
      readonly mode: 'edit';
      readonly session: Session;
    }
  | null;

interface PendingTransition {
  readonly session: Session;
  readonly status: SessionStatus;
}

interface SessionRosterProps {
  readonly campaign: Campaign;
  readonly onBusyChange: (busy: boolean) => void;
}

export function SessionRoster({ campaign, onBusyChange }: SessionRosterProps) {
  const { sessionServices, missionServices, sceneServices, executionContexts } =
    useApplication();

  const campaignId = campaign.id;
  const readOnly = campaign.status === 'archived';

  const [sessions, setSessions] = useState<readonly Session[]>([]);
  const [scenes, setScenes] = useState<readonly Scene[]>([]);
  const [missions, setMissions] = useState<readonly Mission[]>([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorState>(null);
  const [pending, setPending] = useState<PendingTransition | null>(null);

  const requestVersion = useRef(0);
  const mutationLock = useRef(false);

  const refresh = useCallback(async () => {
    const version = ++requestVersion.current;

    setLoading(true);
    setLoadError(null);

    try {
      const [result, missionResult, sceneResult] = await Promise.all([
        sessionServices.queries.list.execute(
          createQuery('session.list', { campaignId }),
          executionContexts.create(),
        ),
        missionServices.queries.list.execute(
          createQuery('mission.list', { campaignId }),
          executionContexts.create(),
        ),
        sceneServices.queries.list.execute(
          createQuery('scene.list', { campaignId }),
          executionContexts.create(),
        ),
      ]);

      if (version !== requestVersion.current) return;

      if (!result.ok) {
        setLoadError(result.error.message);
      } else if (!missionResult.ok) {
        setLoadError(missionResult.error.message);
      } else if (!sceneResult.ok) {
        setLoadError(sceneResult.error.message);
      } else {
        setScenes(sceneResult.value);
        setSessions(result.value);
        setMissions(missionResult.value);
      }
    } catch {
      if (version !== requestVersion.current) return;

      setLoadError('Unable to load campaign sessions.');
    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
      }
    }
  }, [
    campaignId,
    sessionServices,
    missionServices,
    sceneServices,
    executionContexts,
  ]);

  useEffect(() => {
    void refresh();

    return () => {
      requestVersion.current += 1;
    };
  }, [refresh]);

  async function execute(
    command: SessionCommand,
  ): Promise<ApplicationResult<Session>> {
    if (readOnly || mutationLock.current) {
      return applicationFailure(
        createApplicationError(
          'CONFLICT',
          readOnly
            ? 'Archived campaigns cannot be modified.'
            : 'Another session operation is in progress.',
        ),
      );
    }

    mutationLock.current = true;
    setBusy(true);
    onBusyChange(true);
    setError(null);
    setNotice(null);

    try {
      const result = await sessionServices.commands.execute.execute(
        command,
        executionContexts.create(),
      );

      if (result.ok || result.error.code === 'CONFLICT') {
        await refresh();
      }

      return result;
    } catch {
      return applicationFailure(
        createApplicationError(
          'UNEXPECTED_ERROR',
          'The session operation could not be completed.',
        ),
      );
    } finally {
      mutationLock.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  }

  async function confirmTransition() {
    if (!pending || busy) return;

    const result = await execute({
      type: 'session.transition',
      payload: {
        campaignId,
        sessionId: pending.session.id,
        expectedRevision: pending.session.revision,
        status: pending.status,
      },
    });

    setPending(null);

    if (!result.ok) {
      setError(result.error.message);
      return;
    }

    setNotice(`${result.value.title}: ${result.value.status}.`);
  }

  if (editor && !readOnly) {
    return (
      <SessionForm
        key={editor.mode === 'edit' ? editor.session.id : 'new'}
        campaignId={campaignId}
        session={editor.mode === 'edit' ? editor.session : null}
        missions={missions}
        scenes={scenes}
        sessions={sessions}
        busy={busy}
        execute={execute}
        onCancel={() => {
          if (!busy) setEditor(null);
        }}
        onSaved={() => {
          setNotice(
            editor.mode === 'edit' ? 'Session updated.' : 'Session created.',
          );
          setEditor(null);
        }}
      />
    );
  }

  if (pending && !readOnly) {
    return (
      <div className="workspace-stack">
        <h3>Confirm session status change</h3>

        <p>
          {SESSION_STATUS_ACTIONS[pending.status]} {pending.session.title}?
        </p>

        <p className="workspace-muted">
          Session records will be preserved. Ended and cancelled sessions cannot
          be restarted.
        </p>

        <div className="campaign-actions">
          <Button disabled={busy} onClick={() => setPending(null)}>
            Cancel
          </Button>

          <Button
            variant="primary"
            loading={busy}
            onClick={() => void confirmTransition()}
          >
            Confirm status change
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="workspace-stack">
      <p className="workspace-muted">{sessions.length} session(s)</p>

      {readOnly && (
        <p className="workspace-muted">
          This campaign is archived. Sessions are read-only.
        </p>
      )}

      <div className="campaign-actions">
        <Button disabled={busy || loading} onClick={() => void refresh()}>
          Refresh sessions
        </Button>

        {!readOnly && (
          <Button
            variant="primary"
            disabled={busy || loading || loadError !== null}
            onClick={() => {
              setError(null);
              setNotice(null);
              setEditor({ mode: 'create' });
            }}
          >
            New session
          </Button>
        )}
      </div>

      {error && (
        <p className="campaign-error" role="alert">
          {error}
        </p>
      )}

      {notice && (
        <p className="campaign-notice" role="status">
          {notice}
        </p>
      )}

      {loading ? (
        <LoadingState title="Loading sessions" />
      ) : loadError ? (
        <ErrorState
          title="Sessions unavailable"
          description={loadError}
          onRetry={() => void refresh()}
        />
      ) : sessions.length === 0 ? (
        <EmptyState
          title="No sessions yet"
          description={
            readOnly
              ? 'This campaign has no session records.'
              : 'Create a session and optionally link missions and scenes.'
          }
        />
      ) : (
        <div className="workspace-stack">
          {sessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              missions={missions}
              scenes={scenes}
              readOnly={readOnly}
              disabled={busy}
              activeElsewhere={sessions.some(
                (item) =>
                  item.id !== session.id && item.status === 'in-progress',
              )}
              onEdit={() => {
                setError(null);
                setNotice(null);
                setEditor({ mode: 'edit', session });
              }}
              onTransition={(status) => {
                setError(null);
                setNotice(null);
                setPending({ session, status });
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
