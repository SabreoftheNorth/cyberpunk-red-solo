import type { Command } from './command';
import type { CampaignId } from '@domain/shared';

import type {
  ObjectiveId,
  ObjectiveStatus,
  CreateObjectiveInput,
  UpdateObjectiveInput,
} from '@domain/narrative/objectives';

export interface CreateObjectivePayload {
  readonly campaignId: CampaignId;
  readonly input: CreateObjectiveInput;
}

export interface ObjectiveMutationPayload {
  readonly campaignId: CampaignId;
  readonly objectiveId: ObjectiveId;
  readonly expectedRevision: number;
}

export interface UpdateObjectivePayload extends ObjectiveMutationPayload {
  readonly changes: UpdateObjectiveInput;
}

export interface TransitionObjectivePayload extends ObjectiveMutationPayload {
  readonly status: ObjectiveStatus;
}

export type CreateObjectiveCommand = Command<
  'objective.create',
  CreateObjectivePayload
>;

export type UpdateObjectiveCommand = Command<
  'objective.update',
  UpdateObjectivePayload
>;

export type TransitionObjectiveCommand = Command<
  'objective.transition',
  TransitionObjectivePayload
>;

export type ObjectiveCommand =
  CreateObjectiveCommand | UpdateObjectiveCommand | TransitionObjectiveCommand;
