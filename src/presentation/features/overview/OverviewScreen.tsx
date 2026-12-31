import { NarrativeWorkspacePanel } from './NarrativeWorkspacePanel';
import { FolderOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import {
  Badge,
  Button,
  Panel,
  SectionHeading,
  StatusIndicator,
} from '@presentation/components/ui/index';

import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@presentation/components/feedback/index';

import { useCampaignWorkspace } from '@presentation/features/campaigns/workspace/use-campaign-workspace';

export function OverviewScreen({
  title = 'Overview',
}: {
  readonly title?: 'Overview' | 'Missions';
} = {}) {
  const navigate = useNavigate();
  const workspace = useCampaignWorkspace();
  const campaign = workspace.selectedCampaign;

  const contextItems = [
    {
      label: 'Campaign',
      value: campaign?.name ?? '—',
      description: campaign?.status ?? 'No campaign selected',
    },
  ];

  return (
    <div className="workspace-page">
      <SectionHeading
        eyebrow="Campaign workspace"
        title={title}
        description="Your journey through the Time of the Red."
      />

      <div className="workspace-context-grid">
        {contextItems.map((item) => (
          <Panel key={item.label}>
            <div className="workspace-context-card">
              <span className="ui-eyebrow">{item.label}</span>

              <strong
                className="workspace-context-card__value"
                style={{ overflowWrap: 'anywhere' }}
              >
                {item.value}
              </strong>

              <span className="workspace-muted">{item.description}</span>
            </div>
          </Panel>
        ))}
      </div>

      <Panel accent>
        {workspace.loading ? (
          <LoadingState title="Loading campaign workspace" />
        ) : workspace.selectionError ? (
          <div className="workspace-stack">
            <ErrorState
              title="Campaign selection unavailable"
              description={workspace.selectionError.message}
              onRetry={() => void workspace.refresh()}
            />

            <Button onClick={() => navigate('/campaigns')}>
              Campaign manager
            </Button>
          </div>
        ) : campaign ? (
          <div className="workspace-stack">
            <span className="ui-eyebrow">Selected campaign</span>

            <h2 style={{ overflowWrap: 'anywhere' }}>{campaign.name}</h2>

            <div className="campaign-card__metadata">
              <Badge tone="accent">{campaign.approach}</Badge>
              <Badge>{campaign.status}</Badge>
            </div>

            <p className="workspace-muted">
              {[campaign.setting, campaign.settingYear]
                .filter(Boolean)
                .join(' / ') || 'Setting not specified'}
            </p>

            {campaign.startingLocation && (
              <p>Starting location: {campaign.startingLocation}</p>
            )}

            <p
              style={{
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
              }}
            >
              {campaign.description || 'No campaign description.'}
            </p>

            <div>
              <Button variant="primary" onClick={() => navigate('/campaigns')}>
                Manage campaign
              </Button>
            </div>
          </div>
        ) : (
          <EmptyState
            title="No active campaign"
            description="Create or select a campaign to begin your journey."
            icon={<FolderOpen size={28} />}
            action={
              <Button variant="primary" onClick={() => navigate('/campaigns')}>
                Campaign manager
              </Button>
            }
          />
        )}
      </Panel>

      {campaign && !workspace.loading && (
        <NarrativeWorkspacePanel key={campaign.id} campaignId={campaign.id} />
      )}
      <Panel heading="Workspace status">
        <div className="workspace-stack">
          <StatusIndicator label="Local database initialized" tone="success" />

          <StatusIndicator label="Offline-first workspace" tone="success" />

          {campaign ? (
            <StatusIndicator
              label={`Campaign selected: ${campaign.status}`}
              tone="success"
            />
          ) : (
            <StatusIndicator label="No campaign selected" />
          )}
        </div>
      </Panel>
    </div>
  );
}
