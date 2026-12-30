import {
  MISSION_STATUSES,
  canTransitionMission,
} from '@domain/narrative/missions';

import type { Mission, MissionStatus } from '@domain/narrative/missions';

import { Badge, Button, Panel } from '@presentation/components/ui/index';
import { MISSION_STATUS_ACTIONS } from './mission-ui.constants';

interface MissionCardProps {
  readonly mission: Mission;
  readonly readOnly: boolean;
  readonly disabled: boolean;
  readonly onEdit: () => void;
  readonly onTransition: (status: MissionStatus) => void;
}

export function MissionCard({
  mission,
  readOnly,
  disabled,
  onEdit,
  onTransition,
}: MissionCardProps) {
  return (
    <Panel
      heading={mission.title}
      className="campaign-card"
      actions={
        <Badge
          tone={
            mission.status === 'completed'
              ? 'success'
              : mission.status === 'in-progress'
                ? 'info'
                : 'neutral'
          }
        >
          {mission.status}
        </Badge>
      }
    >
      <div className="workspace-stack">
        <div className="campaign-card__metadata">
          <Badge>Position {mission.position}</Badge>
          <Badge>{mission.category}</Badge>
          <Badge>{mission.origin}</Badge>
          <span className="workspace-muted">Revision {mission.revision}</span>
        </div>

        {mission.description && (
          <p className="campaign-card__description">{mission.description}</p>
        )}

        {mission.outcome && (
          <div>
            <strong>Outcome</strong>
            <p className="campaign-card__description">{mission.outcome}</p>
          </div>
        )}

        {mission.notes && (
          <p className="campaign-card__description">{mission.notes}</p>
        )}

        {!readOnly && (
          <div className="campaign-actions">
            <Button disabled={disabled} onClick={onEdit}>
              Edit mission
            </Button>

            {MISSION_STATUSES.filter((status) =>
              canTransitionMission(mission.status, status),
            ).map((status) => (
              <Button
                key={status}
                disabled={disabled}
                onClick={() => onTransition(status)}
              >
                {MISSION_STATUS_ACTIONS[status]}
              </Button>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}
