import {
  OBJECTIVE_STATUSES,
  canTransitionObjective,
} from '@domain/narrative/objectives';

import type { Objective, ObjectiveStatus } from '@domain/narrative/objectives';

import { Badge, Button, Panel } from '@presentation/components/ui/index';
import { OBJECTIVE_STATUS_ACTIONS } from './objective-ui.constants';

interface ObjectiveCardProps {
  readonly objective: Objective;
  readonly readOnly: boolean;
  readonly disabled: boolean;
  readonly onEdit: () => void;
  readonly onTransition: (status: ObjectiveStatus) => void;
}

export function ObjectiveCard({
  objective,
  readOnly,
  disabled,
  onEdit,
  onTransition,
}: ObjectiveCardProps) {
  return (
    <Panel
      heading={objective.title}
      className="campaign-card"
      actions={
        <Badge
          tone={
            objective.status === 'completed'
              ? 'success'
              : objective.status === 'in-progress'
                ? 'info'
                : 'neutral'
          }
        >
          {objective.status}
        </Badge>
      }
    >
      <div className="workspace-stack">
        <div className="campaign-card__metadata">
          <Badge>Position {objective.position}</Badge>
          <Badge>{objective.required ? 'Required' : 'Optional'}</Badge>
          <span className="workspace-muted">Revision {objective.revision}</span>
        </div>

        {objective.description && (
          <p className="campaign-card__description">{objective.description}</p>
        )}

        {objective.outcome && (
          <div>
            <strong>Outcome</strong>
            <p className="campaign-card__description">{objective.outcome}</p>
          </div>
        )}

        {!readOnly && (
          <div className="campaign-actions">
            <Button disabled={disabled} onClick={onEdit}>
              Edit objective
            </Button>

            {OBJECTIVE_STATUSES.filter((status) =>
              canTransitionObjective(objective.status, status),
            ).map((status) => (
              <Button
                key={status}
                disabled={disabled}
                onClick={() => onTransition(status)}
              >
                {OBJECTIVE_STATUS_ACTIONS[status]}
              </Button>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}
