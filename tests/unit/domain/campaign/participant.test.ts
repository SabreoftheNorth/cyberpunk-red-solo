import { describe, expect, it } from 'vitest';

import {
  createParticipant,
  updateParticipant,
  transitionParticipant,
  validateParticipant,
  canTransitionParticipant,
  PARTICIPANT_STATUSES,
  PARTICIPATION_TYPES,
  PARTICIPANT_LIMITS,
} from '@domain/campaign/participants';

import type { CreateParticipantInput } from '@domain/campaign/participants';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../../fixtures/application-dependencies';

function fixture() {
  const clock = new FixedClock();
  const ids = new SequentialIdGenerator();
  const campaignId = ids.generate('campaign');

  function create(input: Partial<CreateParticipantInput> = {}) {
    const result = createParticipant(
      ids.generate('participant'),
      campaignId,
      {
        name: 'Example participant',
        participationType: 'protagonist',
        ...input,
      },
      clock.now(),
    );

    if (!result.ok) throw new Error(result.error.message);

    return result.value;
  }

  return { clock, ids, campaignId, create };
}

describe('Campaign participant domain', () => {
  it.each(PARTICIPATION_TYPES)('creates a %s', (participationType) => {
    const f = fixture();
    const participant = f.create({ participationType });

    expect(participant).toMatchObject({
      campaignId: f.campaignId,
      participationType,
      status: 'active',
      revision: 1,
      notes: '',
    });

    expect(participant.createdAt).toBe(participant.updatedAt);
    expect(validateParticipant(participant).ok).toBe(true);
  });

  it('normalizes textual identity fields', () => {
    const participant = fixture().create({
      name: '  Example  ',
      alias: '  Alias  ',
      role: '  Netrunner  ',
      notes: '  Preserve whitespace  ',
    });

    expect(participant.name).toBe('Example');
    expect(participant.alias).toBe('Alias');
    expect(participant.role).toBe('Netrunner');
    expect(participant.notes).toBe('  Preserve whitespace  ');
  });

  it.each(['', '   ', 'x'.repeat(PARTICIPANT_LIMITS.name + 1)])(
    'rejects invalid names',
    (name) => {
      const f = fixture();

      const result = createParticipant(
        f.ids.generate('participant'),
        f.campaignId,
        { name, participationType: 'protagonist' },
        f.clock.now(),
      );

      expect(result.ok).toBe(false);
    },
  );

  it('rejects blank optional identity fields', () => {
    const f = fixture();

    expect(() => f.create({ alias: '   ' })).toThrow();
    expect(() => f.create({ role: '' })).toThrow();
  });

  it('supports multiple protagonists in one campaign', () => {
    const f = fixture();
    const first = f.create();
    const second = f.create();

    expect(first.id).not.toBe(second.id);
    expect(first.campaignId).toBe(second.campaignId);
    expect(first.participationType).toBe('protagonist');
    expect(second.participationType).toBe('protagonist');
  });

  it('updates details without changing ownership or identity', () => {
    const f = fixture();
    const participant = f.create();

    const result = updateParticipant(
      participant,
      {
        name: 'Updated participant',
        participationType: 'crew-member',
      },
      f.clock.now(),
    );

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).toMatchObject({
      id: participant.id,
      campaignId: participant.campaignId,
      createdAt: participant.createdAt,
      revision: 2,
      name: 'Updated participant',
      participationType: 'crew-member',
      status: 'active',
    });

    expect(participant.revision).toBe(1);
    expect(participant.name).toBe('Example participant');
  });

  it('clears optional fields explicitly', () => {
    const f = fixture();

    const participant = f.create({
      alias: 'Alias',
      role: 'Tech',
    });

    const result = updateParticipant(
      participant,
      { alias: null, role: null },
      f.clock.now(),
    );

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).not.toHaveProperty('alias');
    expect(result.value).not.toHaveProperty('role');
  });

  it('preserves omitted optional fields', () => {
    const f = fixture();

    const participant = f.create({
      alias: 'Alias',
      role: 'Tech',
    });

    const result = updateParticipant(
      participant,
      { notes: 'Updated notes' },
      f.clock.now(),
    );

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value.alias).toBe('Alias');
    expect(result.value.role).toBe('Tech');
  });

  it('rejects noncanonical stored records', () => {
    const participant = fixture().create();

    expect(
      validateParticipant({
        ...participant,
        name: ' Untrimmed ',
      }).ok,
    ).toBe(false);
  });

  it('rejects backward timestamps', () => {
    const f = fixture();
    const participant = f.create();

    f.clock.set('2025-01-01T00:00:00.000Z');

    expect(
      updateParticipant(participant, { name: 'Changed' }, f.clock.now()).ok,
    ).toBe(false);

    expect(
      transitionParticipant(participant, 'inactive', f.clock.now()).ok,
    ).toBe(false);
  });

  const transitions = PARTICIPANT_STATUSES.flatMap((from) =>
    PARTICIPANT_STATUSES.map((to) => ({ from, to })),
  );

  it.each(transitions)('handles $from -> $to', ({ from, to }) => {
    const f = fixture();
    const participant = {
      ...f.create(),
      status: from,
    };

    const result = transitionParticipant(participant, to, f.clock.now());

    expect(canTransitionParticipant(from, to)).toBe(from !== to);
    expect(result.ok).toBe(from !== to);

    if (result.ok) {
      expect(result.value.status).toBe(to);
      expect(result.value.revision).toBe(2);
      expect(result.value.id).toBe(participant.id);
      expect(result.value.campaignId).toBe(f.campaignId);
    }
  });
});
