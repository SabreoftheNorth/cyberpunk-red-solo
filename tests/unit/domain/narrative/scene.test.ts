import { describe, expect, it } from 'vitest';

import {
  SCENE_STATUSES,
  SCENE_LIMITS,
  createScene,
  updateScene,
  transitionScene,
  canTransitionScene,
  validateScene,
  compareScenes,
} from '@domain/narrative/scenes';

import type { CreateSceneInput } from '@domain/narrative/scenes';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../../fixtures/application-dependencies';

function fixture() {
  const clock = new FixedClock();
  const ids = new SequentialIdGenerator();
  const campaignId = ids.generate('campaign');

  function create(input: Partial<CreateSceneInput> = {}) {
    const result = createScene(
      ids.generate('scene'),
      campaignId,
      {
        title: 'Example scene',
        position: 1,
        ...input,
      },
      clock.now(),
    );

    if (!result.ok) throw new Error(result.error.message);

    return result.value;
  }

  return { clock, ids, campaignId, create };
}

describe('Scene domain', () => {
  it('creates a planned scene with canonical metadata', () => {
    const f = fixture();
    const scene = f.create();

    expect(scene).toMatchObject({
      campaignId: f.campaignId,
      title: 'Example scene',
      description: '',
      outcome: '',
      position: 1,
      status: 'planned',
      revision: 1,
    });

    expect(scene.createdAt).toBe(scene.updatedAt);
    expect(validateScene(scene).ok).toBe(true);
  });

  it('normalizes titles and preserves narrative whitespace', () => {
    const scene = fixture().create({
      title: '  Example  ',
      description: '  Description  ',
      outcome: '  Outcome  ',
    });

    expect(scene.title).toBe('Example');
    expect(scene.description).toBe('  Description  ');
    expect(scene.outcome).toBe('  Outcome  ');
  });

  it.each(['', '   ', 'x'.repeat(SCENE_LIMITS.title + 1)])(
    'rejects invalid titles',
    (title) => {
      expect(() => fixture().create({ title })).toThrow();
    },
  );

  it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid position %s',
    (position) => {
      expect(() => fixture().create({ position })).toThrow();
    },
  );

  it('accepts the maximum safe position', () => {
    expect(
      fixture().create({ position: Number.MAX_SAFE_INTEGER }).position,
    ).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('rejects oversized narrative fields', () => {
    const f = fixture();

    expect(() =>
      f.create({
        description: 'x'.repeat(SCENE_LIMITS.description + 1),
      }),
    ).toThrow();

    expect(() =>
      f.create({
        outcome: 'x'.repeat(SCENE_LIMITS.outcome + 1),
      }),
    ).toThrow();
  });

  it('preserves identity and ownership during reordering', () => {
    const f = fixture();
    const original = f.create();

    const result = updateScene(
      original,
      {
        title: 'Updated scene',
        position: 5,
      },
      f.clock.now(),
    );

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).toMatchObject({
      id: original.id,
      campaignId: original.campaignId,
      createdAt: original.createdAt,
      title: 'Updated scene',
      position: 5,
      status: 'planned',
      revision: 2,
    });

    expect(original.position).toBe(1);
    expect(original.revision).toBe(1);
  });

  it('preserves omitted fields and supports clearing text', () => {
    const f = fixture();

    const scene = f.create({
      description: 'Description',
      outcome: 'Outcome',
    });

    const result = updateScene(scene, { outcome: '' }, f.clock.now());

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value.description).toBe('Description');
    expect(result.value.outcome).toBe('');
  });

  it('rejects noncanonical stored titles', () => {
    const scene = fixture().create();

    expect(validateScene({ ...scene, title: ' Untrimmed ' }).ok).toBe(false);
  });

  it('rejects backward timestamps', () => {
    const f = fixture();
    const scene = f.create();

    f.clock.set('2025-01-01T00:00:00.000Z');

    expect(updateScene(scene, { position: 2 }, f.clock.now()).ok).toBe(false);

    expect(transitionScene(scene, 'resolved', f.clock.now()).ok).toBe(false);
  });

  it('allows duplicate titles and positions', () => {
    const f = fixture();
    const first = f.create();
    const second = f.create();

    expect(first.id).not.toBe(second.id);
    expect(first.title).toBe(second.title);
    expect(first.position).toBe(second.position);
  });

  it('sorts by position, timestamp and identifier', () => {
    const f = fixture();

    const first = f.create({ position: 2 });
    const second = f.create({ position: 2 });

    f.clock.set('2026-01-02T00:00:00.000Z');

    const third = f.create({ position: 2 });
    const fourth = f.create({ position: 1 });

    expect(
      [third, second, fourth, first]
        .sort(compareScenes)
        .map((scene) => scene.id),
    ).toEqual([fourth.id, first.id, second.id, third.id]);

    expect(compareScenes(first, first)).toBe(0);
  });

  const transitions = SCENE_STATUSES.flatMap((from) =>
    SCENE_STATUSES.map((to) => ({ from, to })),
  );

  it.each(transitions)('handles $from -> $to', ({ from, to }) => {
    const f = fixture();

    const scene = {
      ...f.create(),
      status: from,
    };

    const result = transitionScene(scene, to, f.clock.now());

    expect(canTransitionScene(from, to)).toBe(from !== to);
    expect(result.ok).toBe(from !== to);

    if (result.ok) {
      expect(result.value.status).toBe(to);
      expect(result.value.revision).toBe(2);
      expect(result.value.id).toBe(scene.id);
      expect(result.value.campaignId).toBe(f.campaignId);
    }
  });
});

describe('Scene-specific domain behavior', () => {
  it('creates standalone scenes without a mission property', () => {
    const scene = fixture().create();

    expect(scene).not.toHaveProperty('missionId');
    expect(scene).toMatchObject({
      outcome: '',
    });
  });

  it('accepts an optional mission identifier', () => {
    const f = fixture();
    const missionId = f.ids.generate('mission');

    expect(f.create({ missionId }).missionId).toBe(missionId);
  });

  it('rejects malformed mission identifiers', () => {
    const f = fixture();

    expect(() =>
      f.create({
        missionId: 'invalid' as NonNullable<CreateSceneInput['missionId']>,
      }),
    ).toThrow();
  });

  it('preserves omitted mission assignments', () => {
    const f = fixture();
    const missionId = f.ids.generate('mission');
    const original = f.create({ missionId });

    const result = updateScene(
      original,
      { title: 'Updated scene' },
      f.clock.now(),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { missionId, revision: 2 },
    });
  });

  it('supports assignment, reassignment and removal', () => {
    const f = fixture();
    const original = f.create();
    const first = f.ids.generate('mission');
    const second = f.ids.generate('mission');

    const assigned = updateScene(original, { missionId: first }, f.clock.now());
    if (!assigned.ok) throw new Error(assigned.error.message);

    expect(assigned.value.missionId).toBe(first);

    const reassigned = updateScene(
      assigned.value,
      { missionId: second },
      f.clock.now(),
    );
    if (!reassigned.ok) throw new Error(reassigned.error.message);

    expect(reassigned.value.missionId).toBe(second);

    const detached = updateScene(
      reassigned.value,
      { missionId: null },
      f.clock.now(),
    );
    if (!detached.ok) throw new Error(detached.error.message);

    expect(detached.value).not.toHaveProperty('missionId');
    expect(detached.value).toMatchObject({
      id: original.id,
      campaignId: original.campaignId,
      createdAt: original.createdAt,
      revision: 4,
    });

    expect(original).not.toHaveProperty('missionId');
  });

  it('preserves outcome whitespace and supports clearing outcomes', () => {
    const f = fixture();
    const original = f.create({ outcome: '  Scene outcome  ' });

    expect(original.outcome).toBe('  Scene outcome  ');

    expect(updateScene(original, { outcome: '' }, f.clock.now())).toMatchObject(
      {
        ok: true,
        value: { outcome: '' },
      },
    );
  });

  it('rejects oversized outcomes', () => {
    expect(() =>
      fixture().create({
        outcome: 'x'.repeat(SCENE_LIMITS.outcome + 1),
      }),
    ).toThrow();
  });

  it('preserves scene details during status transitions', () => {
    const f = fixture();
    const original = f.create({
      missionId: f.ids.generate('mission'),
      outcome: 'Example outcome',
    });

    expect(transitionScene(original, 'resolved', f.clock.now())).toMatchObject({
      ok: true,
      value: {
        ...original,
        status: 'resolved',
        revision: 2,
      },
    });
  });
});

describe('Scene location', () => {
  it('omits an unspecified location', () => {
    expect(fixture().create()).not.toHaveProperty('location');
  });

  it('normalizes location text', () => {
    expect(
      fixture().create({
        location: '  Warehouse  ',
      }).location,
    ).toBe('Warehouse');
  });

  it.each(['', '   ', 'x'.repeat(SCENE_LIMITS.location + 1)])(
    'rejects invalid locations',
    (location) => {
      expect(() => fixture().create({ location })).toThrow();
    },
  );

  it('preserves omitted location updates', () => {
    const f = fixture();
    const original = f.create({ location: 'Warehouse' });

    expect(
      updateScene(original, { title: 'Updated' }, f.clock.now()),
    ).toMatchObject({
      ok: true,
      value: { location: 'Warehouse' },
    });
  });

  it('supports changing and clearing locations', () => {
    const f = fixture();
    const original = f.create({ location: 'Warehouse' });

    const updated = updateScene(
      original,
      { location: 'Office' },
      f.clock.now(),
    );

    if (!updated.ok) throw new Error(updated.error.message);

    expect(updated.value.location).toBe('Office');

    const cleared = updateScene(
      updated.value,
      { location: null },
      f.clock.now(),
    );

    if (!cleared.ok) throw new Error(cleared.error.message);

    expect(cleared.value).not.toHaveProperty('location');
    expect(cleared.value.id).toBe(original.id);
    expect(cleared.value.revision).toBe(3);
  });

  it('rejects noncanonical stored locations', () => {
    const original = fixture().create();

    expect(
      validateScene({
        ...original,
        location: ' Untrimmed ',
      }).ok,
    ).toBe(false);
  });
});
