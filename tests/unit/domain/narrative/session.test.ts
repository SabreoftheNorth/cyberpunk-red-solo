import { describe, expect, it } from 'vitest';
import {
  createSession,
  updateSession,
  transitionSession,
  validateSession,
  compareSessions,
} from '@domain/narrative/sessions';
import { parseEntityId, parseTimestamp } from '@domain/shared';
import type { Result } from '@domain/shared';
function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}
const id = unwrap(
  parseEntityId('00000000-0000-4000-8000-000000000001', 'session'),
);
const owner = unwrap(
  parseEntityId('00000000-0000-4000-8000-000000000002', 'campaign'),
);
const mission = unwrap(
  parseEntityId('00000000-0000-4000-8000-000000000003', 'mission'),
);
const scene = unwrap(
  parseEntityId('00000000-0000-4000-8000-000000000004', 'scene'),
);
const t0 = unwrap(parseTimestamp('2026-01-01T00:00:00.000Z'));
const t1 = unwrap(parseTimestamp('2026-01-01T01:00:00.000Z'));
const t2 = unwrap(parseTimestamp('2026-01-01T02:00:00.000Z'));
const planned = () =>
  unwrap(createSession(id, owner, { title: ' Play ', number: 1 }, t0));
describe('Session domain', () => {
  it('creates normalized planned session', () =>
    expect(planned()).toMatchObject({
      title: 'Play',
      status: 'planned',
      revision: 1,
      missionIds: [],
      sceneIds: [],
      summary: '',
      notes: '',
    }));
  for (const number of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])
    it(`rejects number ${number}`, () =>
      expect(createSession(id, owner, { title: 'Play', number }, t0).ok).toBe(
        false,
      ));
  for (const title of ['', '   ', 'x'.repeat(121)])
    it(`rejects invalid title length ${title.length}`, () =>
      expect(createSession(id, owner, { title, number: 1 }, t0).ok).toBe(
        false,
      ));
  it('rejects duplicate missions', () =>
    expect(
      updateSession(planned(), { missionIds: [mission, mission] }, t1).ok,
    ).toBe(false));
  it('rejects duplicate scenes', () =>
    expect(updateSession(planned(), { sceneIds: [scene, scene] }, t1).ok).toBe(
      false,
    ));
  it('copies association arrays', () => {
    const ids = [mission];
    const s = unwrap(
      updateSession(planned(), { missionIds: ids, sceneIds: [scene] }, t1),
    );
    ids.pop();
    expect(s.missionIds).toEqual([mission]);
    expect(s.sceneIds).toEqual([scene]);
  });
  it('clears associations explicitly', () => {
    const s = unwrap(updateSession(planned(), { missionIds: [mission] }, t1));
    expect(unwrap(updateSession(s, { missionIds: [] }, t2)).missionIds).toEqual(
      [],
    );
  });
  it('preserves identity and increments revision', () =>
    expect(
      unwrap(updateSession(planned(), { summary: 'Summary' }, t1)),
    ).toMatchObject({
      id,
      campaignId: owner,
      revision: 2,
      createdAt: t0,
      updatedAt: t1,
    }));
  it('starts, pauses, resumes and ends', () => {
    const started = unwrap(transitionSession(planned(), 'in-progress', t1));
    const paused = unwrap(transitionSession(started, 'paused', t2));
    const resumed = unwrap(transitionSession(paused, 'in-progress', t2));
    const ended = unwrap(transitionSession(resumed, 'ended', t2));
    expect(ended).toMatchObject({
      startedAt: t1,
      endedAt: t2,
      status: 'ended',
      revision: 5,
    });
    expect(transitionSession(ended, 'in-progress', t2).ok).toBe(false);
  });
  it('cancels before start', () => {
    const s = unwrap(transitionSession(planned(), 'cancelled', t1));
    expect(s.startedAt).toBeUndefined();
    expect(s.endedAt).toBe(t1);
  });
  it('cancels after start', () => {
    const s = unwrap(transitionSession(planned(), 'in-progress', t1));
    expect(unwrap(transitionSession(s, 'cancelled', t2))).toMatchObject({
      startedAt: t1,
      endedAt: t2,
    });
  });
  it('rejects backwards time', () => {
    const s = unwrap(transitionSession(planned(), 'in-progress', t1));
    expect(transitionSession(s, 'paused', t0).ok).toBe(false);
  });
  it('rejects invalid chronology', () => {
    const s = unwrap(transitionSession(planned(), 'in-progress', t1));
    if (s.status !== 'in-progress') {
      throw new Error('Expected an in-progress session.');
    }
    expect(validateSession({ ...s, startedAt: t2 }).ok).toBe(false);
  });
  it('rejects ending a planned session', () =>
    expect(transitionSession(planned(), 'ended', t1).ok).toBe(false));
  it('orders by number', () =>
    expect(
      compareSessions(
        planned(),
        unwrap(updateSession(planned(), { number: 2 }, t1)),
      ),
    ).toBeLessThan(0));
});
