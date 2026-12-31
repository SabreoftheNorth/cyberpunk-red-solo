import { getAllowedSessionTransitions } from '@domain/narrative/sessions';
import type { Session, SessionStatus } from '@domain/narrative/sessions';
import type { Mission } from '@domain/narrative/missions';
import type { Scene } from '@domain/narrative/scenes';
import { Badge, Button, Panel } from '@presentation/components/ui/index';
import { SESSION_STATUS_ACTIONS } from './session-ui.constants';
interface Props {
  session: Session;
  missions: readonly Mission[];
  scenes: readonly Scene[];
  readOnly: boolean;
  disabled: boolean;
  activeElsewhere: boolean;
  onEdit: () => void;
  onTransition: (status: SessionStatus) => void;
}
export function SessionCard({
  session,
  missions,
  scenes,
  readOnly,
  disabled,
  activeElsewhere,
  onEdit,
  onTransition,
}: Props) {
  return (
    <Panel
      heading={session.title}
      className="campaign-card"
      actions={
        <Badge
          tone={
            session.status === 'in-progress'
              ? 'info'
              : session.status === 'ended'
                ? 'success'
                : 'neutral'
          }
        >
          {session.status}
        </Badge>
      }
    >
      <div className="workspace-stack">
        <div className="campaign-card__metadata">
          <Badge>Session {session.number}</Badge>
          <span>Revision {session.revision}</span>
        </div>
        {session.startedAt && (
          <p>
            Started:{' '}
            <time dateTime={session.startedAt}>{session.startedAt}</time>
          </p>
        )}
        {session.endedAt && (
          <p>
            Ended: <time dateTime={session.endedAt}>{session.endedAt}</time>
          </p>
        )}
        {session.summary && (
          <p className="campaign-card__description">{session.summary}</p>
        )}
        {session.notes && (
          <p className="campaign-card__description">{session.notes}</p>
        )}
        <p>
          Missions:{' '}
          {session.missionIds
            .map((id) => missions.find((m) => m.id === id)?.title ?? id)
            .join(', ') || 'None'}
        </p>
        <p>
          Scenes:{' '}
          {session.sceneIds
            .map((id) => scenes.find((s) => s.id === id)?.title ?? id)
            .join(', ') || 'None'}
        </p>
        {!readOnly && (
          <div className="campaign-actions">
            <Button disabled={disabled} onClick={onEdit}>
              Edit session
            </Button>
            {getAllowedSessionTransitions(session.status).map((status) => (
              <Button
                key={status}
                disabled={
                  disabled || (status === 'in-progress' && activeElsewhere)
                }
                onClick={() => onTransition(status)}
              >
                {status === 'in-progress'
                  ? session.status === 'paused'
                    ? 'Resume'
                    : 'Start'
                  : SESSION_STATUS_ACTIONS[status]}
              </Button>
            ))}
          </div>
        )}
        {!readOnly &&
          activeElsewhere &&
          getAllowedSessionTransitions(session.status).includes(
            'in-progress',
          ) && (
            <p className="workspace-muted">
              Pause or end the active session first.
            </p>
          )}
      </div>
    </Panel>
  );
}
