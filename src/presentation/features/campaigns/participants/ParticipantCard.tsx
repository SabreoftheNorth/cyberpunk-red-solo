import {
  PARTICIPANT_STATUSES,
  canTransitionParticipant,
} from '@domain/campaign/participants';

import type {
  CampaignParticipant,
  ParticipantStatus,
} from '@domain/campaign/participants';

import { Badge, Button, Panel } from '@presentation/components/ui/index';

interface ParticipantCardProps {
  readonly participant: CampaignParticipant;
  readonly readOnly: boolean;
  readonly disabled: boolean;
  readonly action: React.ReactNode;
  readonly onEdit: () => void;
  readonly onTransition: (status: ParticipantStatus) => void;
}

import { PARTICIPANT_STATUS_ACTIONS } from './participant-ui.constants';

export function ParticipantCard({
  participant,
  readOnly,
  disabled,
  action,
  onEdit,
  onTransition,
}: ParticipantCardProps) {
  return (
    <Panel
      heading={
        'Participant / ' +
        participant.participationType +
        '\n' +
        participant.name
      }
      className="campaign-card"
      actions={
        <Badge
          tone={
            participant.status === 'active'
              ? 'success'
              : participant.status === 'inactive'
                ? 'warning'
                : 'neutral'
          }
        >
          {participant.status}
        </Badge>
      }
    >
      <div className="workspace-stack">
        <div className="campaign-card__metadata">
          <Badge>{participant.participationType.replaceAll('-', ' ')}</Badge>

          <span className="workspace-muted">
            Revision {participant.revision}
          </span>
        </div>

        {participant.alias && <p>Alias: {participant.alias}</p>}
        {participant.role && <p>Role: {participant.role}</p>}

        {participant.notes && (
          <p className="campaign-card__description">{participant.notes}</p>
        )}

        {!readOnly && (
          <div className="campaign-actions">
            {action}
            <Button disabled={disabled} onClick={onEdit}>
              Edit participant
            </Button>
            <details className="status-choices">
              <summary>Change status</summary>
              <div className="campaign-actions">
                {PARTICIPANT_STATUSES.filter((status) =>
                  canTransitionParticipant(participant.status, status),
                ).map((status) => (
                  <Button
                    key={status}
                    disabled={disabled}
                    onClick={() => onTransition(status)}
                  >
                    {PARTICIPANT_STATUS_ACTIONS[status]}
                  </Button>
                ))}
              </div>
            </details>
          </div>
        )}
      </div>
    </Panel>
  );
}
