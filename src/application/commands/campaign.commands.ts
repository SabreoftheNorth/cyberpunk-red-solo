import type { CampaignId } from '@domain/shared';

import type {
  CreateCampaignInput,
  UpdateCampaignInput,
} from '@domain/campaign';

import type { Command } from './command';

export interface CampaignMutationPayload {
  readonly campaignId: CampaignId;
  readonly expectedRevision: number;
}

export interface UpdateCampaignPayload extends CampaignMutationPayload {
  readonly changes: UpdateCampaignInput;
}

export interface SelectCampaignPayload {
  readonly campaignId: CampaignId;
}

export type CreateCampaignCommand = Command<
  'campaign.create',
  CreateCampaignInput
>;

export type UpdateCampaignCommand = Command<
  'campaign.update',
  UpdateCampaignPayload
>;

export type ActivateCampaignCommand = Command<
  'campaign.activate',
  CampaignMutationPayload
>;

export type PauseCampaignCommand = Command<
  'campaign.pause',
  CampaignMutationPayload
>;

export type CompleteCampaignCommand = Command<
  'campaign.complete',
  CampaignMutationPayload
>;

export type ArchiveCampaignCommand = Command<
  'campaign.archive',
  CampaignMutationPayload
>;

export type RestoreCampaignCommand = Command<
  'campaign.restore',
  CampaignMutationPayload
>;

export type SelectCampaignCommand = Command<
  'workspace.select-campaign',
  SelectCampaignPayload
>;

export type ClearCampaignSelectionCommand = Command<
  'workspace.clear-campaign-selection',
  null
>;

export type CampaignLifecycleCommand =
  | ActivateCampaignCommand
  | PauseCampaignCommand
  | CompleteCampaignCommand
  | ArchiveCampaignCommand
  | RestoreCampaignCommand;

export type CampaignMutationCommand =
  UpdateCampaignCommand | CampaignLifecycleCommand;

export type CampaignCommand =
  | CreateCampaignCommand
  | CampaignMutationCommand
  | SelectCampaignCommand
  | ClearCampaignSelectionCommand;
