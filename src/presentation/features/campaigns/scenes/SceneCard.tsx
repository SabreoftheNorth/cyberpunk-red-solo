import { MissionLinks } from '../../builder/MissionLinks';
import { SCENE_STATUSES, canTransitionScene } from '@domain/narrative/scenes';

import type { Scene, SceneStatus } from '@domain/narrative/scenes';

import { Badge, Button, Panel } from '@presentation/components/ui/index';
import { SCENE_STATUS_ACTIONS } from './scene-ui.constants';

interface SceneCardProps {
  readonly scene: Scene;
  readonly readOnly: boolean;
  readonly disabled: boolean;
  readonly action: React.ReactNode;
  readonly onEdit: () => void;
  readonly onTransition: (status: SceneStatus) => void;
}

export function SceneCard({
  scene,
  readOnly,
  disabled,
  action,
  onEdit,
  onTransition,
}: SceneCardProps) {
  return (
    <Panel
      heading={'Scene / ' + scene.position + '\n' + scene.title}
      className="campaign-card"
      actions={
        <Badge
          tone={
            scene.status === 'resolved'
              ? 'success'
              : scene.status === 'in-progress'
                ? 'info'
                : 'neutral'
          }
        >
          {scene.status}
        </Badge>
      }
    >
      <div className="workspace-stack">
        {scene.missionId && (
          <MissionLinks
            campaignId={scene.campaignId}
            missionId={scene.missionId}
          />
        )}
        <div className="campaign-card__metadata">
          <Badge>Position {scene.position}</Badge>
          <span className="workspace-muted">Revision {scene.revision}</span>
        </div>

        {scene.description && (
          <p className="campaign-card__description">{scene.description}</p>
        )}

        {scene.outcome && (
          <div>
            <strong>Outcome</strong>
            <p className="campaign-card__description">{scene.outcome}</p>
          </div>
        )}

        {scene.location && (
          <p className="campaign-card__description">
            <strong>Location</strong>
            <br />
            {scene.location}
          </p>
        )}

        {!readOnly && (
          <div className="campaign-actions">
            {action}
            <Button disabled={disabled} onClick={onEdit}>
              Edit scene
            </Button>
            <details className="status-choices">
              <summary>Change status</summary>
              <div className="campaign-actions">
                {SCENE_STATUSES.filter((status) =>
                  canTransitionScene(scene.status, status),
                ).map((status) => (
                  <Button
                    key={status}
                    disabled={disabled}
                    onClick={() => onTransition(status)}
                  >
                    {SCENE_STATUS_ACTIONS[status]}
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
