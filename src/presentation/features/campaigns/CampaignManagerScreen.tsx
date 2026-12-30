import { FolderOpen } from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import {
  Badge,
  Button,
  Panel,
  SectionHeading,
} from '@presentation/components/ui/index';

import { EmptyState } from '@presentation/components/feedback/EmptyState';

export function CampaignManagerScreen() {
  const navigate = useNavigate();

  return (
    <div className="workspace-page">
      <SectionHeading
        eyebrow="Campaign management"
        title="Campaign Manager"
        description="Manage your local campaign collection."
        actions={<Badge tone="warning">Phase 1 planned</Badge>}
      />

      <Panel accent>
        <EmptyState
          title="Campaign management is not available yet"
          description="Campaign creation, selection and persistence will be introduced in Phase 1. No campaign records have been created by this screen."
          icon={<FolderOpen size={28} />}
          action={
            <Button onClick={() => navigate('/')}>Return to overview</Button>
          }
        />
      </Panel>

      <Panel heading="Supported campaign approaches">
        <div className="workspace-context-grid">
          <div className="workspace-stack">
            <strong>Authored</strong>
            <p className="workspace-muted">
              Follow a prepared narrative and structured missions.
            </p>
          </div>

          <div className="workspace-stack">
            <strong>Emergent</strong>
            <p className="workspace-muted">
              Discover the story through gameplay and oracle results.
            </p>
          </div>

          <div className="workspace-stack">
            <strong>Hybrid</strong>
            <p className="workspace-muted">
              Combine authored structure with emergent discoveries.
            </p>
          </div>
        </div>
      </Panel>
    </div>
  );
}
