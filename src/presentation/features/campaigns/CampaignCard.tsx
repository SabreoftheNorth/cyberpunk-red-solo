import { ArrowRight, Pencil, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { canTransitionCampaign } from '@domain/campaign';

import type { Campaign } from '@domain/campaign';

import type { CampaignLifecycleCommand } from '@application/commands/campaign.commands';

import { Badge, Button, Panel } from '@presentation/components/ui/index';

interface CampaignCardProps {
  readonly campaign: Campaign;
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly onClear: (() => void) | undefined;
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
  onClear,
  onEdit,
  onParticipants,
  onChapters,
  onMissions,
  onSessions,
  onScenes,
  onObjectives,
  onTransition,
}: CampaignCardProps) {
  const [expanded, setExpanded] = useState(false);
  const archived = campaign.status === 'archived';

  const tone =
    campaign.status === 'active'
      ? 'success'
      : campaign.status === 'paused'
        ? 'warning'
        : 'neutral';

  return (
    <Panel className="campaign-card">
      <header className="campaign-poster">
        <span className="ui-eyebrow">
          {selected ? 'Selected campaign' : 'Campaign details'}
        </span>
        <strong>{campaign.name}</strong>
        <p>
          {[campaign.setting, campaign.settingYear, campaign.startingLocation]
            .filter(Boolean)
            .join(' · ') || 'Setting not specified'}
        </p>
      </header>
      <div className="workspace-stack">
        <div className="campaign-card__metadata">
          <Badge tone={tone}>{campaign.status}</Badge>
          <Badge>{campaign.approach}</Badge>
        </div>
        <p className="campaign-card__description">
          {campaign.description || 'No campaign description.'}
        </p>

        {archived && (
          <p className="workspace-muted">
            Archived from: {campaign.archivedFromStatus}
          </p>
        )}

        <div className="campaign-actions">
          {!archived && (
            <>
              <Button
                variant="primary"
                disabled={disabled}
                leadingIcon={<ArrowRight size={17} />}
                onClick={onSelect}
              >
                {selected ? 'Open campaign' : 'Select campaign'}
              </Button>
              <Button
                disabled={disabled}
                leadingIcon={<Pencil size={16} />}
                onClick={onEdit}
              >
                Edit
              </Button>
              <Button
                disabled={disabled}
                aria-expanded={expanded}
                leadingIcon={<SlidersHorizontal size={16} />}
                onClick={() => setExpanded(!expanded)}
              >
                Status &amp; archive
              </Button>
            </>
          )}
          {onClear && (
            <Button variant="ghost" disabled={disabled} onClick={onClear}>
              Clear selection
            </Button>
          )}
        </div>
        {(expanded || archived) && (
          <div className="campaign-actions">
            <small>Revision {campaign.revision}</small>
            {!archived && (
              <>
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
                    onClick={() =>
                      onTransition('campaign.complete', 'Complete')
                    }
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
        )}
        <div className="campaign-actions library-rosters">
          {' '}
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
        </div>
      </div>
    </Panel>
  );
}
