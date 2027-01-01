import { RosterView } from '../RosterView';
import { RosterDialog } from '../RosterDialog';
import type { RosterNavigation } from '../rosters';
import { useWorkspaceStore } from '@presentation/stores/workspace-store';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Campaign } from '@domain/campaign';

import type { Mission, MissionStatus } from '@domain/narrative/missions';
import type { Chapter } from '@domain/narrative/chapters';

import type { MissionCommand } from '@application/commands/mission.commands';

import type { ApplicationResult } from '@application/shared/application-result';

import { applicationFailure } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { createQuery } from '@application/queries/query';

import { Button } from '@presentation/components/ui/index';

import { useApplication } from '@presentation/providers/use-application';

import { MissionCard } from './MissionCard';
import { MISSION_STATUS_ACTIONS } from './mission-ui.constants';

import { MissionForm } from './MissionForm';

type EditorState =
  | { readonly mode: 'create' }
  | {
      readonly mode: 'edit';
      readonly mission: Mission;
    }
  | null;

interface PendingTransition {
  readonly mission: Mission;
  readonly status: MissionStatus;
}

interface MissionRosterProps {
  readonly campaign: Campaign;
  readonly navigation?: RosterNavigation;
  readonly onBusyChange?: (busy: boolean) => void;
}

export function MissionRoster({
  campaign,
  onBusyChange,
  navigation,
}: MissionRosterProps) {
  const { missionServices, chapterServices, executionContexts } =
    useApplication();

  const campaignId = campaign.id;
  const readOnly = campaign.status === 'archived';

  const [missions, setMissions] = useState<readonly Mission[]>([]);
  const [chapters, setChapters] = useState<readonly Chapter[]>([]);

  const [focus, pick] = useState<string | null>(null);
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
      const [result, chapterResult] = await Promise.all([
        missionServices.queries.list.execute(
          createQuery('mission.list', { campaignId }),
          executionContexts.create(),
        ),
        chapterServices.queries.list.execute(
          createQuery('chapter.list', { campaignId }),
          executionContexts.create(),
        ),
      ]);

      if (version !== requestVersion.current) return;

      if (!result.ok) {
        setLoadError(result.error.message);
      } else if (!chapterResult.ok) {
        setLoadError(chapterResult.error.message);
      } else {
        setMissions(result.value);
        useWorkspaceStore.getState().refreshContext();
        setChapters(chapterResult.value);
      }
    } catch {
      if (version !== requestVersion.current) return;

      setLoadError('Unable to load campaign missions.');
    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
      }
    }
  }, [campaignId, missionServices, chapterServices, executionContexts]);

  useEffect(() => {
    void refresh();

    return () => {
      requestVersion.current += 1;
    };
  }, [refresh]);

  async function execute(
    command: MissionCommand,
  ): Promise<ApplicationResult<Mission>> {
    if (readOnly || mutationLock.current) {
      return applicationFailure(
        createApplicationError(
          'CONFLICT',
          readOnly
            ? 'Archived campaigns cannot be modified.'
            : 'Another mission operation is in progress.',
        ),
      );
    }

    mutationLock.current = true;
    setBusy(true);
    onBusyChange?.(true);
    setError(null);
    setNotice(null);

    try {
      const result = await missionServices.commands.execute.execute(
        command,
        executionContexts.create(),
      );

      if (result.ok) pick(result.value.id);
      if (result.ok || result.error.code === 'CONFLICT') {
        await refresh();
      }

      return result;
    } catch {
      return applicationFailure(
        createApplicationError(
          'UNEXPECTED_ERROR',
          'The mission operation could not be completed.',
        ),
      );
    } finally {
      mutationLock.current = false;
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  async function confirmTransition() {
    if (!pending || busy) return;

    const result = await execute({
      type: 'mission.transition',
      payload: {
        campaignId,
        missionId: pending.mission.id,
        expectedRevision: pending.mission.revision,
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

  return (
    <>
      <RosterView
        chapters={chapters}
        section="missions"
        records={missions}
        navigation={navigation}
        campaign={campaign}
        loading={loading}
        loadError={loadError}
        busy={busy}
        error={error}
        notice={notice}
        refresh={() => void refresh()}
        focus={focus}
        pick={pick}
        create={() => {
          setError(null);
          setNotice(null);
          setEditor({ mode: 'create' });
        }}
      >
        {(mission, action) => (
          <MissionCard
            key={mission.id}
            action={action}
            mission={mission}
            readOnly={readOnly}
            disabled={busy}
            onEdit={() => {
              setError(null);
              setNotice(null);
              setEditor({ mode: 'edit', mission });
            }}
            onTransition={(status) => {
              setError(null);
              setNotice(null);
              setPending({ mission, status });
            }}
          />
        )}
      </RosterView>
      {editor && !readOnly && (
        <RosterDialog
          title={editor.mode === 'edit' ? 'Edit mission' : 'New mission'}
          busy={busy}
          close={() => setEditor(null)}
        >
          {(cancel) => (
            <MissionForm
              key={editor.mode === 'edit' ? editor.mission.id : 'new'}
              campaignId={campaignId}
              mission={editor.mode === 'edit' ? editor.mission : null}
              chapters={chapters}
              missions={missions}
              busy={busy}
              execute={execute}
              onCancel={cancel}
              onSaved={() => {
                setNotice(
                  editor.mode === 'edit'
                    ? 'Mission updated.'
                    : 'Mission created.',
                );
                setEditor(null);
              }}
            />
          )}
        </RosterDialog>
      )}
      {pending && !readOnly && (
        <RosterDialog
          title="Confirm mission status change"
          busy={busy}
          close={() => setPending(null)}
        >
          {() => (
            <div className="workspace-stack">
              <p>
                {MISSION_STATUS_ACTIONS[pending.status]} {pending.mission.title}
                ?
              </p>

              <p className="workspace-muted">
                Mission records will be preserved. Status changes can be
                reversed.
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
          )}
        </RosterDialog>
      )}
    </>
  );
}
