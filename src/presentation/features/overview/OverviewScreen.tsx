import { FolderOpen } from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import {
  Button,
  Panel,
  SectionHeading,
  StatusIndicator,
} from '@presentation/components/ui/index';

import { EmptyState } from '@presentation/components/feedback/EmptyState';

const CONTEXT_ITEMS = [
  {
    label: 'Campaign',
    description: 'No active campaign',
  },
  {
    label: 'Mission',
    description: 'No active mission',
  },
  {
    label: 'Session',
    description: 'No active session',
  },
] as const;

export function OverviewScreen() {
  const navigate = useNavigate();

  return (
    <div className="workspace-page">
      <SectionHeading
        eyebrow="Campaign workspace"
        title="Overview"
        description="Your journey through the Time of the Red."
      />

      <div className="workspace-context-grid">
        {CONTEXT_ITEMS.map((item) => (
          <Panel key={item.label}>
            <div className="workspace-context-card">
              <span className="ui-eyebrow">{item.label}</span>

              <strong className="workspace-context-card__value">—</strong>

              <span className="workspace-muted">{item.description}</span>
            </div>
          </Panel>
        ))}
      </div>

      <Panel accent>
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
      </Panel>

      <Panel heading="Workspace status">
        <div className="workspace-stack">
          <StatusIndicator label="Local database initialized" tone="success" />

          <StatusIndicator label="Offline-first workspace" tone="success" />

          <StatusIndicator label="No active session" />
        </div>
      </Panel>
    </div>
  );
}
