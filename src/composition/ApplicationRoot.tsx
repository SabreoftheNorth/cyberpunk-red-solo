import { useState } from 'react';
import { Button } from '@presentation/components/ui';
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

  const packs = dependencies.contentPersistence;
  const [limited, setLimited] = useState(false);
  function download() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([packs.exportExcluded()], { type: 'application/json' }),
    );
    link.download = 'private-unavailable-packs.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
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

  if (startup.status === 'error' && !limited) {
    return (
      <main className="ui-startup">
        <Panel accent className="ui-startup__panel">
          <p className="ui-eyebrow">Storage error</p>

          <ErrorState
            title="Initialization failed"
            description={`${startup.message} No automatic database reset has been performed.`}
            onRetry={retry}
          />
          {packs.recoveryMessage &&
            startup.message ===
              'Unavailable packs: ' + packs.recoveryMessage && (
              <>
                <p>
                  Unavailable packs stay untouched. Imports and automatic
                  presets will be disabled. History stays available.
                </p>
                <Button
                  onClick={() => {
                    if (packs.continueValidated()) setLimited(true);
                  }}
                >
                  Continue with validated packs
                </Button>
                <Button onClick={download}>
                  Export private excluded records
                </Button>
              </>
            )}
        </Panel>
      </main>
    );
  }

  return (
    <ApplicationProvider dependencies={dependencies}>
      <CampaignWorkspaceProvider>
        {limited && (
          <div className="pack-warning" role="status">
            Limited library · Imports and presets suspended. Unavailable packs:{' '}
            {packs.recoveryMessage}{' '}
            <Button size="sm" onClick={download}>
              Export private excluded records
            </Button>
          </div>
        )}
        <App />
      </CampaignWorkspaceProvider>
    </ApplicationProvider>
  );
}
