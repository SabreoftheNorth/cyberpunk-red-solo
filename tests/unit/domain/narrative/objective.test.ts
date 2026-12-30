import { describe, expect, it } from 'vitest';

import {
  createObjective,
  updateObjective,
  transitionObjective,
  validateObjective,
  compareObjectives,
  OBJECTIVE_STATUSES,
} from '@domain/narrative/objectives';

import type { CreateObjectiveInput } from '@domain/narrative/objectives';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../../fixtures/application-dependencies';

function fixture() {
  const ids = new SequentialIdGenerator();
  const clock = new FixedClock();
  const campaignId = ids.generate('campaign');
  const missionId = ids.generate('mission');

  function create(input: Partial<CreateObjectiveInput> = {}) {
    return createObjective(
      ids.generate('objective'),
      campaignId,
      {
        missionId,
        title: 'Retrieve the records',
        position: 1,
        ...input,
      },
      clock.now(),
    );
  }

  function valid(input: Partial<CreateObjectiveInput> = {}) {
    const result = create(input);
    if (!result.ok) throw new Error(result.error.message);
    return result.value;
  }

  return { ids, clock, campaignId, missionId, create, valid };
}

describe('Objective creation', () => {
  it('creates a required pending objective with initial metadata', () => {
    const f = fixture();

    expect(f.valid()).toMatchObject({
      campaignId: f.campaignId,
      missionId: f.missionId,
      title: 'Retrieve the records',
      position: 1,
      required: true,
      status: 'pending',
      description: '',
      outcome: '',
      revision: 1,
      createdAt: f.clock.now(),
      updatedAt: f.clock.now(),
    });
  });

  it('supports optional objectives', () => {
    expect(fixture().valid({ required: false }).required).toBe(false);
  });

  it('normalizes titles', () => {
    expect(fixture().valid({ title: '  Example  ' }).title).toBe('Example');
  });

  it('preserves narrative whitespace', () => {
    expect(
      fixture().valid({
        description: '  Description  ',
        outcome: '  Outcome  ',
      }),
    ).toMatchObject({
      description: '  Description  ',
      outcome: '  Outcome  ',
    });
  });

  it.each(['', '   ', 'x'.repeat(121)])('rejects invalid titles', (title) => {
    expect(fixture().create({ title }).ok).toBe(false);
  });

  it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid position %s',
    (position) => {
      expect(fixture().create({ position }).ok).toBe(false);
    },
  );

  it('accepts the maximum safe position', () => {
    expect(
      fixture().create({
        position: Number.MAX_SAFE_INTEGER,
      }).ok,
    ).toBe(true);
  });

  it('rejects excessive descriptions', () => {
    expect(
      fixture().create({
        description: 'x'.repeat(10_001),
      }).ok,
    ).toBe(false);
  });

  it('rejects excessive outcomes', () => {
    expect(
      fixture().create({
        outcome: 'x'.repeat(10_001),
      }).ok,
    ).toBe(false);
  });

  it('rejects malformed mission identifiers', () => {
    expect(
      fixture().create({
        missionId: 'invalid' as CreateObjectiveInput['missionId'],
      }).ok,
    ).toBe(false);
  });

  it('rejects missing mission identifiers', () => {
    const f = fixture();

    expect(
      createObjective(
        f.ids.generate('objective'),
        f.campaignId,
        { title: 'Example', position: 1 } as CreateObjectiveInput,
        f.clock.now(),
      ).ok,
    ).toBe(false);
  });

  it.each(['true', 1, null, {}])(
    'rejects nonboolean importance',
    (required) => {
      expect(
        fixture().create({
          required: required as unknown as boolean,
        }).ok,
      ).toBe(false);
    },
  );
});

describe('Objective updates', () => {
  it('updates details while preserving identity and ownership', () => {
    const f = fixture();
    const original = f.valid();

    expect(
      updateObjective(
        original,
        {
          title: 'Updated',
          description: 'New description',
          required: false,
          position: 3,
          outcome: 'Resolved',
        },
        f.clock.now(),
      ),
    ).toEqual({
      ok: true,
      value: {
        ...original,
        title: 'Updated',
        description: 'New description',
        required: false,
        position: 3,
        outcome: 'Resolved',
        revision: 2,
      },
    });

    expect(original.revision).toBe(1);
    expect(original.required).toBe(true);
  });

  it('preserves omitted fields', () => {
    const f = fixture();
    const original = f.valid({ required: false, outcome: 'Outcome' });

    expect(updateObjective(original, {}, f.clock.now())).toEqual({
      ok: true,
      value: { ...original, revision: 2 },
    });
  });

  it('supports clearing narrative content', () => {
    const f = fixture();
    const original = f.valid({
      description: 'Description',
      outcome: 'Outcome',
    });

    expect(
      updateObjective(
        original,
        {
          description: '',
          outcome: '',
        },
        f.clock.now(),
      ),
    ).toMatchObject({
      ok: true,
      value: { description: '', outcome: '' },
    });
  });

  it('rejects invalid changes', () => {
    const f = fixture();

    expect(updateObjective(f.valid(), { position: 0 }, f.clock.now()).ok).toBe(
      false,
    );
  });

  it('rejects backward timestamps', () => {
    const f = fixture();
    const original = f.valid();
    f.clock.set('2025-01-01T00:00:00.000Z');

    expect(
      updateObjective(original, { title: 'Updated' }, f.clock.now()).ok,
    ).toBe(false);
  });

  it('rejects noncanonical stored titles', () => {
    expect(
      validateObjective({
        ...fixture().valid(),
        title: '  Invalid  ',
      }).ok,
    ).toBe(false);
  });

  it('rejects invalid stored revisions', () => {
    expect(
      validateObjective({
        ...fixture().valid(),
        revision: 0,
      }).ok,
    ).toBe(false);
  });
});

describe('Objective lifecycle', () => {
  const pairs = OBJECTIVE_STATUSES.flatMap((from) =>
    OBJECTIVE_STATUSES.map((to) => ({ from, to })),
  );

  it.each(pairs)('$from to $to', ({ from, to }) => {
    const f = fixture();
    const original = {
      ...f.valid({ required: false, outcome: 'Outcome' }),
      status: from,
    };

    const result = transitionObjective(original, to, f.clock.now());

    if (from === to) {
      expect(result.ok).toBe(false);
    } else {
      expect(result).toEqual({
        ok: true,
        value: {
          ...original,
          status: to,
          revision: 2,
        },
      });
    }
  });

  it('rejects unknown statuses', () => {
    const f = fixture();

    expect(
      transitionObjective(
        f.valid(),
        'unknown' as (typeof OBJECTIVE_STATUSES)[number],
        f.clock.now(),
      ).ok,
    ).toBe(false);
  });
});

describe('Objective ordering', () => {
  it('orders by position', () => {
    const f = fixture();
    const first = f.valid({ position: 1 });
    const second = f.valid({ position: 2 });

    expect([second, first].sort(compareObjectives)).toEqual([first, second]);
  });

  it('breaks equal-position ties deterministically', () => {
    const f = fixture();
    const first = f.valid();
    const second = f.valid();

    expect([second, first].sort(compareObjectives)).toEqual([first, second]);
  });
});
