import { describe, expect, it } from 'vitest';

import {
  CHAPTER_STATUSES,
  CHAPTER_LIMITS,
  createChapter,
  updateChapter,
  transitionChapter,
  canTransitionChapter,
  validateChapter,
  compareChapters,
} from '@domain/narrative/chapters';

import type { CreateChapterInput } from '@domain/narrative/chapters';

import {
  FixedClock,
  SequentialIdGenerator,
} from '../../../fixtures/application-dependencies';

function fixture() {
  const clock = new FixedClock();
  const ids = new SequentialIdGenerator();
  const campaignId = ids.generate('campaign');

  function create(input: Partial<CreateChapterInput> = {}) {
    const result = createChapter(
      ids.generate('chapter'),
      campaignId,
      {
        title: 'Example chapter',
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

describe('Chapter domain', () => {
  it('creates a planned chapter with canonical metadata', () => {
    const f = fixture();
    const chapter = f.create();

    expect(chapter).toMatchObject({
      campaignId: f.campaignId,
      title: 'Example chapter',
      description: '',
      notes: '',
      position: 1,
      status: 'planned',
      revision: 1,
    });

    expect(chapter.createdAt).toBe(chapter.updatedAt);
    expect(validateChapter(chapter).ok).toBe(true);
  });

  it('normalizes titles and preserves narrative whitespace', () => {
    const chapter = fixture().create({
      title: '  Example  ',
      description: '  Description  ',
      notes: '  Notes  ',
    });

    expect(chapter.title).toBe('Example');
    expect(chapter.description).toBe('  Description  ');
    expect(chapter.notes).toBe('  Notes  ');
  });

  it.each(['', '   ', 'x'.repeat(CHAPTER_LIMITS.title + 1)])(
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
        description: 'x'.repeat(CHAPTER_LIMITS.description + 1),
      }),
    ).toThrow();

    expect(() =>
      f.create({
        notes: 'x'.repeat(CHAPTER_LIMITS.notes + 1),
      }),
    ).toThrow();
  });

  it('preserves identity and ownership during reordering', () => {
    const f = fixture();
    const original = f.create();

    const result = updateChapter(
      original,
      {
        title: 'Updated chapter',
        position: 5,
      },
      f.clock.now(),
    );

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value).toMatchObject({
      id: original.id,
      campaignId: original.campaignId,
      createdAt: original.createdAt,
      title: 'Updated chapter',
      position: 5,
      status: 'planned',
      revision: 2,
    });

    expect(original.position).toBe(1);
    expect(original.revision).toBe(1);
  });

  it('preserves omitted fields and supports clearing text', () => {
    const f = fixture();

    const chapter = f.create({
      description: 'Description',
      notes: 'Notes',
    });

    const result = updateChapter(chapter, { notes: '' }, f.clock.now());

    if (!result.ok) throw new Error(result.error.message);

    expect(result.value.description).toBe('Description');
    expect(result.value.notes).toBe('');
  });

  it('rejects noncanonical stored titles', () => {
    const chapter = fixture().create();

    expect(validateChapter({ ...chapter, title: ' Untrimmed ' }).ok).toBe(
      false,
    );
  });

  it('rejects backward timestamps', () => {
    const f = fixture();
    const chapter = f.create();

    f.clock.set('2025-01-01T00:00:00.000Z');

    expect(updateChapter(chapter, { position: 2 }, f.clock.now()).ok).toBe(
      false,
    );

    expect(transitionChapter(chapter, 'completed', f.clock.now()).ok).toBe(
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
        .sort(compareChapters)
        .map((chapter) => chapter.id),
    ).toEqual([fourth.id, first.id, second.id, third.id]);

    expect(compareChapters(first, first)).toBe(0);
  });

  const transitions = CHAPTER_STATUSES.flatMap((from) =>
    CHAPTER_STATUSES.map((to) => ({ from, to })),
  );

  it.each(transitions)('handles $from -> $to', ({ from, to }) => {
    const f = fixture();

    const chapter = {
      ...f.create(),
      status: from,
    };

    const result = transitionChapter(chapter, to, f.clock.now());

    expect(canTransitionChapter(from, to)).toBe(from !== to);
    expect(result.ok).toBe(from !== to);

    if (result.ok) {
      expect(result.value.status).toBe(to);
      expect(result.value.revision).toBe(2);
      expect(result.value.id).toBe(chapter.id);
      expect(result.value.campaignId).toBe(f.campaignId);
    }
  });
});
