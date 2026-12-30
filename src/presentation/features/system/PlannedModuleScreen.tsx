import { useNavigate } from 'react-router-dom';

import type { ModuleDefinition } from '@presentation/routes/module-registry';

import {
  Badge,
  Button,
  Panel,
  SectionHeading,
} from '@presentation/components/ui/index';

import { EmptyState } from '@presentation/components/feedback/EmptyState';

export interface PlannedModuleScreenProps {
  readonly module: ModuleDefinition;
}

export function PlannedModuleScreen({ module }: PlannedModuleScreenProps) {
  const navigate = useNavigate();

  const Icon = module.icon;

  return (
    <div className="workspace-page">
      <SectionHeading
        eyebrow={`${module.group} workspace`}
        title={module.label}
        description={module.description}
        actions={
          <Badge tone="warning">Phase {module.targetPhase} planned</Badge>
        }
      />

      <Panel accent>
        <EmptyState
          title={`${module.label} is not available yet`}
          description="This module has a dedicated workspace. Its gameplay functionality will be introduced in a later development phase."
          icon={<Icon size={28} />}
          action={
            <Button onClick={() => navigate('/')}>Return to overview</Button>
          }
        />
      </Panel>

      <Panel heading="Module information">
        <dl className="workspace-definition-list">
          <dt>Development status</dt>
          <dd>Planned</dd>

          <dt>Target phase</dt>
          <dd>{module.targetPhase}</dd>

          <dt>Campaign context</dt>
          <dd>{module.requiresCampaign ? 'Required' : 'Not required'}</dd>
        </dl>
      </Panel>
    </div>
  );
}
