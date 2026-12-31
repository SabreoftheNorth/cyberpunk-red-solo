import type { Command } from './command';
import type { CampaignId } from '@domain/shared';

import type {
  SessionId,
  SessionStatus,
  CreateSessionInput,
  UpdateSessionInput,
} from '@domain/narrative/sessions';

export interface CreateSessionPayload {
  readonly campaignId: CampaignId;
  readonly input: CreateSessionInput;
}

export interface SessionMutationPayload {
  readonly campaignId: CampaignId;
  readonly sessionId: SessionId;
  readonly expectedRevision: number;
}

export interface UpdateSessionPayload extends SessionMutationPayload {
  readonly changes: UpdateSessionInput;
}

export interface TransitionSessionPayload extends SessionMutationPayload {
  readonly status: SessionStatus;
}

export type CreateSessionCommand = Command<
  'session.create',
  CreateSessionPayload
>;

export type UpdateSessionCommand = Command<
  'session.update',
  UpdateSessionPayload
>;

export type TransitionSessionCommand = Command<
  'session.transition',
  TransitionSessionPayload
>;

export type SessionCommand =
  CreateSessionCommand | UpdateSessionCommand | TransitionSessionCommand;
