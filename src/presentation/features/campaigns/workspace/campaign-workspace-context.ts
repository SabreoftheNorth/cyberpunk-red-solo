import { createContext } from 'react';

import type { Campaign } from '@domain/campaign';

import type { CampaignCommand } from '@application/commands/campaign.commands';
import type { ApplicationError } from '@application/shared/application-error';
import type { ApplicationResult } from '@application/shared/application-result';

export interface CampaignWorkspaceState {
  readonly campaigns: readonly Campaign[];
  readonly selectedCampaign: Campaign | null;
  readonly loading: boolean;
  readonly busy: boolean;
  readonly listError: ApplicationError | null;
  readonly selectionError: ApplicationError | null;
}

export interface CampaignWorkspaceController extends CampaignWorkspaceState {
  refresh(): Promise<void>;

  execute(
    command: CampaignCommand,
  ): Promise<ApplicationResult<Campaign | null>>;
}

export const CampaignWorkspaceContext =
  createContext<CampaignWorkspaceController | null>(null);
