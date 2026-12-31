import { ApplicationProvider } from '@presentation/providers/ApplicationProvider';

import { CampaignWorkspaceProvider } from '@presentation/features/campaigns/workspace/CampaignWorkspaceProvider';

import { App } from '@presentation/app/App';

import { Panel } from '@presentation/components/ui/Panel';

import {
  LoadingState,
  ErrorState,
} from '@presentation/components/feedback/index';

import { openDatabase } from '@infrastructure/persistence/database/database-lifecycle';

import { createDependencies } from './create-dependencies';

import { useApplicationStartup } from './startup/use-application-startup';

const dependencies = createDependencies();

async function initializeApplication() {
  const opened = await openDatabase(dependencies.database);
  if (!opened.ok) return opened;
  return dependencies.contentPersistence.restore();
}

export function ApplicationRoot() {
  const { state: startup, retry } = useApplicationStartup(
    initializeApplication,
  );

  if (startup.status === 'loading') {
    return (
      <main className="ui-startup">
        <Panel accent className="ui-startup__panel">
          <p className="ui-eyebrow">System initialization</p>

          <LoadingState
            title="Opening local database"
            description="Preparing Solo Companion."
          />
        </Panel>
      </main>
    );
  }

  if (startup.status === 'error') {
    return (
      <main className="ui-startup">
        <Panel accent className="ui-startup__panel">
          <p className="ui-eyebrow">Storage error</p>

          <ErrorState
            title="Initialization failed"
            description={`${startup.message} No automatic database reset has been performed.`}
            onRetry={retry}
          />
        </Panel>
      </main>
    );
  }

  return (
    <ApplicationProvider dependencies={dependencies}>
      <CampaignWorkspaceProvider>
        <App />
      </CampaignWorkspaceProvider>
    </ApplicationProvider>
  );
}
