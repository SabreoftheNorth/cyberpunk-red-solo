import { RosterView } from '../RosterView';
import { RosterDialog } from '../RosterDialog';
import type { RosterNavigation } from '../rosters';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Campaign } from '@domain/campaign';

import type {
  CampaignParticipant,
  ParticipantStatus,
} from '@domain/campaign/participants';

import type { ParticipantCommand } from '@application/commands/participant.commands';

import type { ApplicationResult } from '@application/shared/application-result';

import { applicationFailure } from '@application/shared/application-result';

import { createApplicationError } from '@application/shared/application-error';

import { createQuery } from '@application/queries/query';

import { Button } from '@presentation/components/ui/index';

import { useApplication } from '@presentation/providers/use-application';

import { ParticipantCard } from './ParticipantCard';
import { PARTICIPANT_STATUS_ACTIONS } from './participant-ui.constants';

import { ParticipantForm } from './ParticipantForm';

type EditorState =
  | { readonly mode: 'create' }
  | {
      readonly mode: 'edit';
      readonly participant: CampaignParticipant;
    }
  | null;

interface PendingTransition {
  readonly participant: CampaignParticipant;
  readonly status: ParticipantStatus;
}

interface ParticipantRosterProps {
  readonly campaign: Campaign;
  readonly navigation?: RosterNavigation;
  readonly onBusyChange?: (busy: boolean) => void;
}

export function ParticipantRoster({
  campaign,
  onBusyChange,
  navigation,
}: ParticipantRosterProps) {
  const { participantServices, executionContexts } = useApplication();

  const campaignId = campaign.id;
  const readOnly = campaign.status === 'archived';

  const [participants, setParticipants] = useState<
    readonly CampaignParticipant[]
  >([]);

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
      const result = await participantServices.queries.list.execute(
        createQuery('participant.list', { campaignId }),
        executionContexts.create(),
      );

      if (version !== requestVersion.current) return;

      if (result.ok) {
        setParticipants(result.value);
      } else {
        setLoadError(result.error.message);
      }
    } catch {
      if (version !== requestVersion.current) return;

      setLoadError('Unable to load campaign participants.');
    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
      }
    }
  }, [campaignId, participantServices, executionContexts]);

  useEffect(() => {
    void refresh();

    return () => {
      requestVersion.current += 1;
    };
  }, [refresh]);

  async function execute(
    command: ParticipantCommand,
  ): Promise<ApplicationResult<CampaignParticipant>> {
    if (readOnly || mutationLock.current) {
      return applicationFailure(
        createApplicationError(
          'CONFLICT',
          readOnly
            ? 'Archived campaigns cannot be modified.'
            : 'Another participant operation is in progress.',
        ),
      );
    }

    mutationLock.current = true;
    setBusy(true);
    onBusyChange?.(true);
    setError(null);
    setNotice(null);

    try {
      const result = await participantServices.commands.execute.execute(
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
          'The participant operation could not be completed.',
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
      type: 'participant.transition',
      payload: {
        campaignId,
        participantId: pending.participant.id,
        expectedRevision: pending.participant.revision,
        status: pending.status,
      },
    });

    setPending(null);

    if (!result.ok) {
      setError(result.error.message);
      return;
    }

    setNotice(`${result.value.name}: ${result.value.status}.`);
  }

  return (
    <>
      <RosterView
        section="participants"
        records={participants}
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
        {(participant, action) => (
          <ParticipantCard
            key={participant.id}
            action={action}
            participant={participant}
            readOnly={readOnly}
            disabled={busy}
            onEdit={() => {
              setError(null);
              setNotice(null);
              setEditor({ mode: 'edit', participant });
            }}
            onTransition={(status) => {
              setError(null);
              setNotice(null);
              setPending({ participant, status });
            }}
          />
        )}
      </RosterView>
      {editor && !readOnly && (
        <RosterDialog
          title={
            editor.mode === 'edit' ? 'Edit participant' : 'New participant'
          }
          busy={busy}
          close={() => setEditor(null)}
        >
          {(cancel) => (
            <ParticipantForm
              key={editor.mode === 'edit' ? editor.participant.id : 'new'}
              campaignId={campaignId}
              participant={editor.mode === 'edit' ? editor.participant : null}
              busy={busy}
              execute={execute}
              onCancel={cancel}
              onSaved={() => {
                setNotice(
                  editor.mode === 'edit'
                    ? 'Participant updated.'
                    : 'Participant created.',
                );
                setEditor(null);
              }}
            />
          )}
        </RosterDialog>
      )}
      {pending && !readOnly && (
        <RosterDialog
          title="Confirm participant status change"
          busy={busy}
          close={() => setPending(null)}
        >
          {() => (
            <div className="workspace-stack">
              <p>
                {PARTICIPANT_STATUS_ACTIONS[pending.status]}{' '}
                {pending.participant.name}?
              </p>

              <p className="workspace-muted">
                Participant records will be preserved. Status changes can be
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
