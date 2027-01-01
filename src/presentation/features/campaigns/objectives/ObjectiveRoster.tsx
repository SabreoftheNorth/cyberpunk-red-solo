import { RosterView } from '../RosterView';
import { RosterDialog } from '../RosterDialog';
import type { RosterNavigation } from '../rosters';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Campaign } from '@domain/campaign';

import type { Objective, ObjectiveStatus } from '@domain/narrative/objectives';
import type { Mission } from '@domain/narrative/missions';

import type { ObjectiveCommand } from '@application/commands/objective.commands';

import type { ApplicationResult } from '@application/shared/application-result';

import { applicationFailure } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { createQuery } from '@application/queries/query';

import { Button } from '@presentation/components/ui/index';

import { useApplication } from '@presentation/providers/use-application';

import { ObjectiveCard } from './ObjectiveCard';
import { OBJECTIVE_STATUS_ACTIONS } from './objective-ui.constants';

import { ObjectiveForm } from './ObjectiveForm';

type EditorState =
  | { readonly mode: 'create' }
  | {
      readonly mode: 'edit';
      readonly objective: Objective;
    }
  | null;

interface PendingTransition {
  readonly objective: Objective;
  readonly status: ObjectiveStatus;
}

interface ObjectiveRosterProps {
  readonly campaign: Campaign;
  readonly navigation?: RosterNavigation;
  readonly onBusyChange?: (busy: boolean) => void;
}

export function ObjectiveRoster({
  campaign,
  onBusyChange,
  navigation,
}: ObjectiveRosterProps) {
  const { objectiveServices, missionServices, executionContexts } =
    useApplication();

  const campaignId = campaign.id;
  const readOnly = campaign.status === 'archived';

  const [objectives, setObjectives] = useState<readonly Objective[]>([]);
  const [missions, setMissions] = useState<readonly Mission[]>([]);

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
      const [result, missionResult] = await Promise.all([
        objectiveServices.queries.list.execute(
          createQuery('objective.list', { campaignId }),
          executionContexts.create(),
        ),
        missionServices.queries.list.execute(
          createQuery('mission.list', { campaignId }),
          executionContexts.create(),
        ),
      ]);

      if (version !== requestVersion.current) return;

      if (!result.ok) {
        setLoadError(result.error.message);
      } else if (!missionResult.ok) {
        setLoadError(missionResult.error.message);
      } else {
        setObjectives(result.value);
        setMissions(missionResult.value);
      }
    } catch {
      if (version !== requestVersion.current) return;

      setLoadError('Unable to load campaign objectives.');
    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
      }
    }
  }, [campaignId, objectiveServices, missionServices, executionContexts]);

  useEffect(() => {
    void refresh();

    return () => {
      requestVersion.current += 1;
    };
  }, [refresh]);

  async function execute(
    command: ObjectiveCommand,
  ): Promise<ApplicationResult<Objective>> {
    if (readOnly || mutationLock.current) {
      return applicationFailure(
        createApplicationError(
          'CONFLICT',
          readOnly
            ? 'Archived campaigns cannot be modified.'
            : 'Another objective operation is in progress.',
        ),
      );
    }

    mutationLock.current = true;
    setBusy(true);
    onBusyChange?.(true);
    setError(null);
    setNotice(null);

    try {
      const result = await objectiveServices.commands.execute.execute(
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
          'The objective operation could not be completed.',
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
      type: 'objective.transition',
      payload: {
        campaignId,
        objectiveId: pending.objective.id,
        expectedRevision: pending.objective.revision,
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
        missions={missions}
        section="objectives"
        records={objectives}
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
        blocked={missions.length === 0}
        create={() => {
          setError(null);
          setNotice(null);
          setEditor({ mode: 'create' });
        }}
      >
        {(objective, action) => (
          <ObjectiveCard
            key={objective.id}
            action={action}
            objective={objective}
            readOnly={readOnly}
            disabled={busy}
            onEdit={() => {
              setError(null);
              setNotice(null);
              setEditor({ mode: 'edit', objective });
            }}
            onTransition={(status) => {
              setError(null);
              setNotice(null);
              setPending({ objective, status });
            }}
          />
        )}
      </RosterView>
      {editor && !readOnly && (
        <RosterDialog
          title={editor.mode === 'edit' ? 'Edit objective' : 'New objective'}
          busy={busy}
          close={() => setEditor(null)}
        >
          {(cancel) => (
            <ObjectiveForm
              key={editor.mode === 'edit' ? editor.objective.id : 'new'}
              campaignId={campaignId}
              objective={editor.mode === 'edit' ? editor.objective : null}
              missions={missions}
              objectives={objectives}
              busy={busy}
              execute={execute}
              onCancel={cancel}
              onSaved={() => {
                setNotice(
                  editor.mode === 'edit'
                    ? 'Objective updated.'
                    : 'Objective created.',
                );
                setEditor(null);
              }}
            />
          )}
        </RosterDialog>
      )}
      {pending && !readOnly && (
        <RosterDialog
          title="Confirm objective status change"
          busy={busy}
          close={() => setPending(null)}
        >
          {() => (
            <div className="workspace-stack">
              <p>
                {OBJECTIVE_STATUS_ACTIONS[pending.status]}{' '}
                {pending.objective.title}?
              </p>

              <p className="workspace-muted">
                Objective records will be preserved. Status changes can be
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
