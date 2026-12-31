import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestDatabase } from '../../fixtures/persistence-fixtures';
import {
  FixedClock,
  SequentialIdGenerator,
} from '../../fixtures/application-dependencies';
import { createCampaign } from '@domain/campaign';
import {
  createSession,
  transitionSession,
  updateSession,
} from '@domain/narrative/sessions';
import { DexieSessionRepository } from '@infrastructure/persistence/repositories/dexie-session-repository';
import type { Result } from '@domain/shared';
function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}
let db: ReturnType<typeof createTestDatabase>;
let repo: DexieSessionRepository;
let ids: SequentialIdGenerator;
const clock = new FixedClock();
let owner: ReturnType<typeof createOwner>;
function createOwner() {
  return unwrap(
    createCampaign(
      ids.generate('campaign'),
      { name: 'Test', approach: 'hybrid' },
      clock.now(),
    ),
  );
}
function session(number = 1) {
  return unwrap(
    createSession(
      ids.generate('session'),
      owner.id,
      { title: 'Play', number },
      clock.now(),
    ),
  );
}
beforeEach(async () => {
  db = createTestDatabase();
  repo = new DexieSessionRepository(db);
  ids = new SequentialIdGenerator();
  owner = createOwner();
  await db.open();
  await db.campaigns.add(owner);
});
afterEach(async () => {
  db.close();
  await db.delete();
});
describe('Session repository', () => {
  it('creates and retrieves', async () => {
    const s = session();
    expect((await repo.create(s)).ok).toBe(true);
    expect(await repo.getById(owner.id, s.id)).toEqual({ ok: true, value: s });
  });
  it('rejects duplicate number', async () => {
    await repo.create(session());
    expect(await repo.create(session())).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });
  });
  it('orders sessions', async () => {
    const b = session(2),
      a = session();
    await repo.create(b);
    await repo.create(a);
    expect(await repo.listByCampaign(owner.id)).toEqual({
      ok: true,
      value: [a, b],
    });
  });
  it('rejects missing mission', async () => {
    const s = { ...session(), missionIds: [ids.generate('mission')] };
    expect(await repo.create(s)).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });
  it('rejects missing scene', async () => {
    const s = { ...session(), sceneIds: [ids.generate('scene')] };
    expect(await repo.create(s)).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });
  it('enforces one active session even for concurrent updates', async () => {
    const a = session(),
      b = session(2);
    await repo.create(a);
    await repo.create(b);
    const results = await Promise.all([
      repo.update(unwrap(transitionSession(a, 'in-progress', clock.now())), 1),
      repo.update(unwrap(transitionSession(b, 'in-progress', clock.now())), 1),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.find((r) => !r.ok)).toMatchObject({
      error: { code: 'CONFLICT' },
    });
  });
  it('rejects stale revisions', async () => {
    const a = session();
    await repo.create(a);
    const b = unwrap(updateSession(a, { notes: 'New' }, clock.now()));
    expect((await repo.update(b, 1)).ok).toBe(true);
    expect(await repo.update(b, 1)).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });
  });
});
