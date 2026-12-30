import type { Command } from './command';
import type { CampaignId } from '@domain/shared';

import type {
  MissionId,
  MissionStatus,
  CreateMissionInput,
  UpdateMissionInput,
} from '@domain/narrative/missions';

export interface CreateMissionPayload {
  readonly campaignId: CampaignId;
  readonly input: CreateMissionInput;
}

export interface MissionMutationPayload {
  readonly campaignId: CampaignId;
  readonly missionId: MissionId;
  readonly expectedRevision: number;
}

export interface UpdateMissionPayload extends MissionMutationPayload {
  readonly changes: UpdateMissionInput;
}

export interface TransitionMissionPayload extends MissionMutationPayload {
  readonly status: MissionStatus;
}

export type CreateMissionCommand = Command<
  'mission.create',
  CreateMissionPayload
>;

export type UpdateMissionCommand = Command<
  'mission.update',
  UpdateMissionPayload
>;

export type TransitionMissionCommand = Command<
  'mission.transition',
  TransitionMissionPayload
>;

export type MissionCommand =
  CreateMissionCommand | UpdateMissionCommand | TransitionMissionCommand;
