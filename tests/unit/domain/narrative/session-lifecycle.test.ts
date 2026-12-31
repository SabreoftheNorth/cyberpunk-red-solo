import { describe, expect, it } from 'vitest';
import {
  SESSION_STATUSES,
  canTransitionSession,
  getAllowedSessionTransitions,
} from '@domain/narrative/sessions';

const allowed = [
  'planned:in-progress',
  'planned:cancelled',
  'in-progress:paused',
  'in-progress:ended',
  'in-progress:cancelled',
  'paused:in-progress',
  'paused:ended',
  'paused:cancelled',
];

describe('Session lifecycle policy', () => {
  for (const current of SESSION_STATUSES) {
    for (const target of SESSION_STATUSES) {
      it(`${current} -> ${target}`, () => {
        expect(canTransitionSession(current, target)).toBe(
          allowed.includes(`${current}:${target}`),
        );
      });
    }
  }

  it('returns an independent transition collection', () => {
    const first = getAllowedSessionTransitions('planned');
    const second = getAllowedSessionTransitions('planned');

    expect(first).toEqual(second);
    expect(first).not.toBe(second);
  });
});
