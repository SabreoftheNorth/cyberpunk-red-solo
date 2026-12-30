import { describe, expect, it } from 'vitest';

import {
  createEntityMetadata,
  validateEntityMetadata,
  reviseEntityMetadata,
} from '@domain/shared/entity';

import { parseEntityId } from '@domain/shared/entity-id';
import { parseTimestamp } from '@domain/shared/timestamp';

import type { EntityId } from '@domain/shared/entity-id';
import type { Timestamp } from '@domain/shared/timestamp';

function createFixture() {
  const id = parseEntityId('550e8400-e29b-41d4-a716-446655440000', 'mission');

  const created = parseTimestamp('2026-01-01T00:00:00.000Z');

  const later = parseTimestamp('2026-01-02T00:00:00.000Z');

  if (!id.ok || !created.ok || !later.ok) {
    throw new Error('Invalid test fixture.');
  }

  const result = createEntityMetadata(id.value, created.value);

  if (!result.ok) {
    throw new Error('Metadata creation failed.');
  }

  return {
    metadata: result.value,
    later: later.value,
  };
}

describe('Entity metadata', () => {
  it('initializes metadata with revision one', () => {
    const { metadata } = createFixture();

    expect(metadata.revision).toBe(1);
    expect(metadata.createdAt).toBe(metadata.updatedAt);
  });

  it('validates correctly initialized metadata', () => {
    const { metadata } = createFixture();

    expect(validateEntityMetadata(metadata)).toEqual({
      ok: true,
      value: metadata,
    });
  });

  it('rejects invalid identifiers during creation', () => {
    const { metadata } = createFixture();

    expect(
      createEntityMetadata('invalid' as EntityId<'mission'>, metadata.createdAt)
        .ok,
    ).toBe(false);
  });

  it('rejects invalid creation timestamps', () => {
    const { metadata } = createFixture();

    expect(createEntityMetadata(metadata.id, 'invalid' as Timestamp).ok).toBe(
      false,
    );
  });

  it('rejects corrupted metadata identifiers', () => {
    const { metadata } = createFixture();

    expect(
      validateEntityMetadata({
        ...metadata,
        id: 'invalid' as EntityId<'mission'>,
      }).ok,
    ).toBe(false);
  });

  it('rejects corrupted metadata timestamps', () => {
    const { metadata } = createFixture();

    expect(
      validateEntityMetadata({
        ...metadata,
        updatedAt: 'invalid' as Timestamp,
      }).ok,
    ).toBe(false);
  });

  it.each([
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER + 1,
  ])('rejects invalid revision: %s', (revision) => {
    const { metadata } = createFixture();

    expect(
      validateEntityMetadata({
        ...metadata,
        revision,
      }).ok,
    ).toBe(false);
  });

  it('rejects update times before creation', () => {
    const { metadata, later } = createFixture();

    expect(
      validateEntityMetadata({
        ...metadata,
        createdAt: later,
      }).ok,
    ).toBe(false);
  });

  it('increments revisions during updates', () => {
    const { metadata, later } = createFixture();

    expect(reviseEntityMetadata(metadata, later)).toEqual({
      ok: true,
      value: {
        ...metadata,
        updatedAt: later,
        revision: 2,
      },
    });
  });

  it('preserves original metadata', () => {
    const { metadata, later } = createFixture();

    reviseEntityMetadata(metadata, later);

    expect(metadata.revision).toBe(1);
    expect(metadata.updatedAt).toBe(metadata.createdAt);
  });

  it('allows multiple updates within the same millisecond', () => {
    const { metadata } = createFixture();

    expect(reviseEntityMetadata(metadata, metadata.updatedAt)).toMatchObject({
      ok: true,
      value: {
        revision: 2,
      },
    });
  });

  it('rejects backwards update timestamps', () => {
    const { metadata, later } = createFixture();

    expect(
      reviseEntityMetadata(
        {
          ...metadata,
          updatedAt: later,
        },
        metadata.createdAt,
      ).ok,
    ).toBe(false);
  });

  it('rejects invalid update timestamps', () => {
    const { metadata } = createFixture();

    expect(reviseEntityMetadata(metadata, 'invalid' as Timestamp).ok).toBe(
      false,
    );
  });

  it('rejects updates to invalid metadata', () => {
    const { metadata, later } = createFixture();

    expect(
      reviseEntityMetadata(
        {
          ...metadata,
          revision: 0,
        },
        later,
      ).ok,
    ).toBe(false);
  });

  it('prevents revision overflow', () => {
    const { metadata, later } = createFixture();

    expect(
      reviseEntityMetadata(
        {
          ...metadata,
          revision: Number.MAX_SAFE_INTEGER,
        },
        later,
      ).ok,
    ).toBe(false);
  });
});
