import { useContext } from 'react';

import { CampaignWorkspaceContext } from './campaign-workspace-context';

export function useCampaignWorkspace() {
  const workspace = useContext(CampaignWorkspaceContext);

  if (!workspace) {
    throw new Error('CampaignWorkspaceProvider is missing.');
  }

  return workspace;
}
