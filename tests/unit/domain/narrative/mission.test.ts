import { describe, expect, it } from 'vitest';

import {
  MISSION_STATUSES,
  MISSION_CATEGORIES,
  MISSION_ORIGINS,
  MISSION_LIMITS,
  createMission,
  updateMission,
  transitionMission,
  canTransitionMission,
  validateMission,
  compareMissions,
} from '@domain/narrative/missions';

import type { CreateMissionInput } from '@domain/narrative/missions';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../../fixtures/application-dependencies';

function fixture() {
  const clock = new FixedClock();
  const ids = new SequentialIdGenerator();
  const campaignId = ids.generate('campaign');

  function create(input: Partial<CreateMissionInput> = {}) {
    const result = createMission(
      ids.generate('mission'),
      campaignId,
      {
        category: 'main',
        origin: 'authored',
        title: 'Example mission',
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

describe('Mission domain', () => {
  it('creates a planned mission with canonical metadata', () => {
    const f = fixture();
    const mission = f.create();

    expect(mission).toMatchObject({
      campaignId: f.campaignId,
      title: 'Example mission',
      description: '',
      notes: '',
      position: 1,
      status: 'planned',
      revision: 1,
    });

    expect(mission.createdAt).toBe(mission.updatedAt);
    expect(validateMission(mission).ok).toBe(true);
  });

  it('normalizes titles and preserves narrative whitespace', () => {
    const mission = fixture().create({
      title: '  Example  ',
      description: '  Description  ',
      notes: '  Notes  ',
    });

    expect(mission.title).toBe('Example');
    expect(mission.description).toBe('  Description  ');
    expect(mission.notes).toBe('  Notes  ');
  });

  it.each(['', '   ', 'x'.repeat(MISSION_LIMITS.title + 1)])(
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
        description: 'x'.repeat(MISSION_LIMITS.description + 1),
      }),
    ).toThrow();

    expect(() =>
      f.create({
        notes: 'x'.repeat(MISSION_LIMITS.notes + 1),
      }),
    ).toThrow();
  });

  it('preserves identity and ownership during reordering', () => {
    const f = fixture();
    const original = f.create();

    const result = updateMission(
      original,
      {
        title: 'Updated mission',
        position: 5,
      },
      f.clock.now(),
    );

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).toMatchObject({
      id: original.id,
      campaignId: original.campaignId,
      createdAt: original.createdAt,
      title: 'Updated mission',
      position: 5,
      status: 'planned',
      revision: 2,
    });

    expect(original.position).toBe(1);
    expect(original.revision).toBe(1);
  });

  it('preserves omitted fields and supports clearing text', () => {
    const f = fixture();

    const mission = f.create({
      description: 'Description',
      notes: 'Notes',
    });

    const result = updateMission(mission, { notes: '' }, f.clock.now());

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value.description).toBe('Description');
    expect(result.value.notes).toBe('');
  });

  it('rejects noncanonical stored titles', () => {
    const mission = fixture().create();

    expect(validateMission({ ...mission, title: ' Untrimmed ' }).ok).toBe(
      false,
    );
  });

  it('rejects backward timestamps', () => {
    const f = fixture();
    const mission = f.create();

    f.clock.set('2025-01-01T00:00:00.000Z');

    expect(updateMission(mission, { position: 2 }, f.clock.now()).ok).toBe(
      false,
    );

    expect(transitionMission(mission, 'completed', f.clock.now()).ok).toBe(
      false,
    );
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
        .sort(compareMissions)
        .map((mission) => mission.id),
    ).toEqual([fourth.id, first.id, second.id, third.id]);

    expect(compareMissions(first, first)).toBe(0);
  });

  const transitions = MISSION_STATUSES.flatMap((from) =>
    MISSION_STATUSES.map((to) => ({ from, to })),
  );

  it.each(transitions)('handles $from -> $to', ({ from, to }) => {
    const f = fixture();

    const mission = {
      ...f.create(),
      status: from,
    };

    const result = transitionMission(mission, to, f.clock.now());

    expect(canTransitionMission(from, to)).toBe(from !== to);
    expect(result.ok).toBe(from !== to);

    if (result.ok) {
      expect(result.value.status).toBe(to);
      expect(result.value.revision).toBe(2);
      expect(result.value.id).toBe(mission.id);
      expect(result.value.campaignId).toBe(f.campaignId);
    }
  });
});

describe('Mission-specific domain behavior', () => {
  it('creates standalone missions without a chapter property', () => {
    const mission = fixture().create();

    expect(mission).not.toHaveProperty('chapterId');
    expect(mission).toMatchObject({
      category: 'main',
      origin: 'authored',
      outcome: '',
    });
  });

  const combinations = MISSION_CATEGORIES.flatMap((category) =>
    MISSION_ORIGINS.map((origin) => ({ category, origin })),
  );

  it.each(combinations)(
    'accepts $category missions with $origin origin',
    ({ category, origin }) => {
      expect(fixture().create({ category, origin })).toMatchObject({
        category,
        origin,
        status: 'planned',
      });
    },
  );

  it('rejects invalid categories and origins', () => {
    const f = fixture();

    expect(() =>
      f.create({
        category: 'invalid' as CreateMissionInput['category'],
      }),
    ).toThrow();

    expect(() =>
      f.create({
        origin: 'invalid' as CreateMissionInput['origin'],
      }),
    ).toThrow();
  });

  it('accepts an optional chapter identifier', () => {
    const f = fixture();
    const chapterId = f.ids.generate('chapter');

    expect(f.create({ chapterId }).chapterId).toBe(chapterId);
  });

  it('rejects malformed chapter identifiers', () => {
    const f = fixture();

    expect(() =>
      f.create({
        chapterId: 'invalid' as NonNullable<CreateMissionInput['chapterId']>,
      }),
    ).toThrow();
  });

  it('preserves omitted chapter assignments', () => {
    const f = fixture();
    const chapterId = f.ids.generate('chapter');
    const original = f.create({ chapterId });

    const result = updateMission(
      original,
      { title: 'Updated mission' },
      f.clock.now(),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { chapterId, revision: 2 },
    });
  });

  it('supports assignment, reassignment and removal', () => {
    const f = fixture();
    const original = f.create();
    const first = f.ids.generate('chapter');
    const second = f.ids.generate('chapter');

    const assigned = updateMission(
      original,
      { chapterId: first },
      f.clock.now(),
    );
    if (!assigned.ok) throw new Error(assigned.error.message);

    expect(assigned.value.chapterId).toBe(first);

    const reassigned = updateMission(
      assigned.value,
      { chapterId: second },
      f.clock.now(),
    );
    if (!reassigned.ok) throw new Error(reassigned.error.message);

    expect(reassigned.value.chapterId).toBe(second);

    const detached = updateMission(
      reassigned.value,
      { chapterId: null },
      f.clock.now(),
    );
    if (!detached.ok) throw new Error(detached.error.message);

    expect(detached.value).not.toHaveProperty('chapterId');
    expect(detached.value).toMatchObject({
      id: original.id,
      campaignId: original.campaignId,
      createdAt: original.createdAt,
      revision: 4,
    });

    expect(original).not.toHaveProperty('chapterId');
  });

  it('preserves outcome whitespace and supports clearing outcomes', () => {
    const f = fixture();
    const original = f.create({ outcome: '  Mission outcome  ' });

    expect(original.outcome).toBe('  Mission outcome  ');

    expect(
      updateMission(original, { outcome: '' }, f.clock.now()),
    ).toMatchObject({
      ok: true,
      value: { outcome: '' },
    });
  });

  it('rejects oversized outcomes', () => {
    expect(() =>
      fixture().create({
        outcome: 'x'.repeat(MISSION_LIMITS.outcome + 1),
      }),
    ).toThrow();
  });

  it('preserves mission details during status transitions', () => {
    const f = fixture();
    const original = f.create({
      chapterId: f.ids.generate('chapter'),
      category: 'gig',
      origin: 'generated',
      outcome: 'Example outcome',
    });

    expect(
      transitionMission(original, 'completed', f.clock.now()),
    ).toMatchObject({
      ok: true,
      value: {
        ...original,
        status: 'completed',
        revision: 2,
      },
    });
  });
});
