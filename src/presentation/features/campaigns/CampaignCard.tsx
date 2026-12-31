import { canTransitionCampaign } from '@domain/campaign';

import type { Campaign } from '@domain/campaign';

import type { CampaignLifecycleCommand } from '@application/commands/campaign.commands';

import { Badge, Button, Panel } from '@presentation/components/ui/index';

interface CampaignCardProps {
  readonly campaign: Campaign;
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly onSelect: () => void;
  readonly onEdit: () => void;
  readonly onParticipants: () => void;
  readonly onChapters: () => void;
  readonly onMissions: () => void;
  readonly onSessions: () => void;
  readonly onScenes: () => void;
  readonly onObjectives: () => void;
  readonly onTransition: (
    type: CampaignLifecycleCommand['type'],
    label: string,
  ) => void;
}

export function CampaignCard({
  campaign,
  selected,
  disabled,
  onSelect,
  onEdit,
  onParticipants,
  onChapters,
  onMissions,
  onSessions,
  onScenes,
  onObjectives,
  onTransition,
}: CampaignCardProps) {
  const archived = campaign.status === 'archived';

  const tone =
    campaign.status === 'active'
      ? 'success'
      : campaign.status === 'paused'
        ? 'warning'
        : 'neutral';

  return (
    <Panel
      accent={selected}
      heading={campaign.name}
      actions={<Badge tone={tone}>{campaign.status}</Badge>}
      className="campaign-card"
    >
      <div className="workspace-stack">
        <div className="campaign-card__metadata">
          <Badge>{campaign.approach}</Badge>
          {selected && <Badge tone="accent">Selected</Badge>}
          <span className="workspace-muted">Revision {campaign.revision}</span>
        </div>

        <div className="campaign-card__setting">
          {[campaign.setting, campaign.settingYear]
            .filter(Boolean)
            .join(' / ') || 'Setting not specified'}
        </div>

        {campaign.startingLocation && (
          <p className="workspace-muted">
            Starting location: {campaign.startingLocation}
          </p>
        )}

        <p className="campaign-card__description">
          {campaign.description || 'No campaign description.'}
        </p>

        {archived && (
          <p className="workspace-muted">
            Archived from: {campaign.archivedFromStatus}
          </p>
        )}

        <div className="campaign-actions">
          <Button disabled={disabled} onClick={onParticipants}>
            Participants
          </Button>

          <Button disabled={disabled} onClick={onChapters}>
            Chapters
          </Button>
          <Button disabled={disabled} onClick={onMissions}>
            Missions
          </Button>
          <Button disabled={disabled} onClick={onSessions}>
            Sessions
          </Button>
          <Button disabled={disabled} onClick={onScenes}>
            Scenes
          </Button>
          <Button disabled={disabled} onClick={onObjectives}>
            Objectives
          </Button>

          {!archived && (
            <>
              <Button
                variant={selected ? 'secondary' : 'primary'}
                disabled={disabled || selected}
                onClick={onSelect}
              >
                {selected ? 'Selected' : 'Select campaign'}
              </Button>

              <Button disabled={disabled} onClick={onEdit}>
                Edit
              </Button>

              {canTransitionCampaign(campaign.status, 'active') && (
                <Button
                  disabled={disabled}
                  onClick={() =>
                    onTransition(
                      'campaign.activate',
                      campaign.status === 'draft'
                        ? 'Activate'
                        : campaign.status === 'completed'
                          ? 'Reopen'
                          : 'Resume',
                    )
                  }
                >
                  {campaign.status === 'draft'
                    ? 'Activate'
                    : campaign.status === 'completed'
                      ? 'Reopen'
                      : 'Resume'}
                </Button>
              )}

              {canTransitionCampaign(campaign.status, 'paused') && (
                <Button
                  disabled={disabled}
                  onClick={() => onTransition('campaign.pause', 'Pause')}
                >
                  Pause
                </Button>
              )}

              {canTransitionCampaign(campaign.status, 'completed') && (
                <Button
                  disabled={disabled}
                  onClick={() => onTransition('campaign.complete', 'Complete')}
                >
                  Complete
                </Button>
              )}

              <Button
                variant="danger"
                disabled={disabled}
                onClick={() => onTransition('campaign.archive', 'Archive')}
              >
                Archive
              </Button>
            </>
          )}

          {archived && (
            <Button
              disabled={disabled}
              onClick={() => onTransition('campaign.restore', 'Restore')}
            >
              Restore campaign
            </Button>
          )}
        </div>
      </div>
    </Panel>
  );
}
