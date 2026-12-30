import { useNavigate } from 'react-router-dom';

import { APP_INFO } from '@presentation/app/app-info';

import {
  Button,
  Panel,
  SectionHeading,
} from '@presentation/components/ui/index';

import { Select } from '@presentation/components/forms/Select';

import { useWorkspaceStore } from '@presentation/stores/workspace-store';

const DENSITY_OPTIONS = [
  {
    value: 'comfortable',
    label: 'Comfortable',
  },
  {
    value: 'compact',
    label: 'Compact',
  },
] as const;

export function SettingsScreen() {
  const navigate = useNavigate();

  const density = useWorkspaceStore((state) => state.density);

  const setDensity = useWorkspaceStore((state) => state.setDensity);

  const collapsed = useWorkspaceStore((state) => state.sidebarCollapsed);

  const setCollapsed = useWorkspaceStore((state) => state.setSidebarCollapsed);

  const resetWorkspace = useWorkspaceStore((state) => state.resetWorkspace);

  return (
    <div className="workspace-page">
      <SectionHeading
        eyebrow="System configuration"
        title="Settings"
        description="Configure your local workspace."
      />

      <Panel
        heading="Workspace preferences"
        description="These preferences apply to the current application session."
      >
        <div className="workspace-stack">
          <Select
            label="Display density"
            options={DENSITY_OPTIONS}
            value={density}
            onChange={(event) => {
              const value = event.target.value;

              if (value === 'comfortable' || value === 'compact') {
                setDensity(value);
              }
            }}
          />

          <label className="workspace-checkbox">
            <input
              type="checkbox"
              checked={collapsed}
              onChange={(event) => setCollapsed(event.target.checked)}
            />
            Collapse desktop sidebar
          </label>

          <div>
            <Button onClick={resetWorkspace}>Reset preferences</Button>
          </div>
        </div>
      </Panel>

      <Panel heading="Application information">
        <dl className="workspace-definition-list">
          <dt>Application</dt>
          <dd>{APP_INFO.name}</dd>

          <dt>Game system</dt>
          <dd>{APP_INFO.franchise}</dd>

          <dt>Version</dt>
          <dd>{APP_INFO.version}</dd>

          <dt>Development phase</dt>
          <dd>{APP_INFO.developmentPhase}</dd>

          <dt>Storage</dt>
          <dd>Local IndexedDB</dd>
        </dl>
      </Panel>

      {import.meta.env.DEV && (
        <Panel
          heading="Development tools"
          description="Internal presentation and component inspection."
        >
          <Button onClick={() => navigate('/design-system')}>
            Open design system
          </Button>
        </Panel>
      )}
    </div>
  );
}
