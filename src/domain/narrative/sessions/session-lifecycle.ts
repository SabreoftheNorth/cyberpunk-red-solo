import type { SessionStatus } from './session.types';

const TRANSITIONS: Readonly<Record<SessionStatus, readonly SessionStatus[]>> = {
  planned: ['in-progress', 'cancelled'],
  'in-progress': ['paused', 'ended', 'cancelled'],
  paused: ['in-progress', 'ended', 'cancelled'],
  ended: [],
  cancelled: [],
};

export function getAllowedSessionTransitions(
  status: SessionStatus,
): readonly SessionStatus[] {
  return [...TRANSITIONS[status]];
}

export function canTransitionSession(
  current: SessionStatus,
  target: SessionStatus,
): boolean {
  return TRANSITIONS[current].includes(target);
}
