import type { ReactNode } from 'react';

import { vi } from 'vitest';

import { applicationFailure } from '@application/shared/application-result';
import { createApplicationError } from '@application/shared/application-error';

import { CampaignWorkspaceContext } from '@presentation/features/campaigns/workspace/campaign-workspace-context';

import type { CampaignWorkspaceController } from '@presentation/features/campaigns/workspace/campaign-workspace-context';

export function createCampaignWorkspaceFixture(
  overrides: Partial<CampaignWorkspaceController> = {},
): CampaignWorkspaceController {
  return {
    campaigns: [],
    selectedCampaign: null,
    loading: false,
    busy: false,
    listError: null,
    selectionError: null,
    refresh: vi.fn(async () => {}),
    execute: vi.fn(async () =>
      applicationFailure(
        createApplicationError(
          'UNEXPECTED_ERROR',
          'No campaign command implementation configured.',
        ),
      ),
    ),
    ...overrides,
  };
}

export function TestCampaignWorkspaceProvider({
  children,
  workspace = createCampaignWorkspaceFixture(),
}: {
  readonly children: ReactNode;
  readonly workspace?: CampaignWorkspaceController;
}) {
  return (
    <CampaignWorkspaceContext.Provider value={workspace}>
      {children}
    </CampaignWorkspaceContext.Provider>
  );
}
