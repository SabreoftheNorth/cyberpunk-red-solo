import { describe, expect, it } from 'vitest';

import {
  isValidEntityId,
  parseEntityId,
  parseCampaignId,
  entityIdsEqual,
} from '@domain/shared/entity-id';

const VALID_ID = '550e8400-e29b-41d4-a716-446655440000';

const OTHER_ID = '550e8400-e29b-41d4-a716-446655440001';

describe('Entity identifiers', () => {
  it('accepts a valid UUID', () => {
    expect(isValidEntityId(VALID_ID)).toBe(true);
  });

  it('accepts uppercase UUID input', () => {
    expect(isValidEntityId(VALID_ID.toUpperCase())).toBe(true);
  });

  it('normalizes UUIDs to lowercase', () => {
    expect(parseEntityId(VALID_ID.toUpperCase(), 'mission')).toEqual({
      ok: true,
      value: VALID_ID,
    });
  });

  it('parses campaign identifiers', () => {
    expect(parseCampaignId(VALID_ID)).toEqual({
      ok: true,
      value: VALID_ID,
    });
  });

  it.each([
    '',
    'invalid',
    null,
    undefined,
    123,
    {},
    '00000000-0000-0000-0000-000000000000',
    '550e8400-e29b-91d4-a716-446655440000',
    '550e8400-e29b-41d4-7716-446655440000',
    `${VALID_ID} `,
  ])('rejects invalid UUID input: %s', (value) => {
    expect(isValidEntityId(value)).toBe(false);
  });

  it('returns a structured identifier failure', () => {
    expect(parseEntityId('invalid', 'mission')).toMatchObject({
      ok: false,
      error: {
        code: 'INVALID_IDENTIFIER',
        details: {
          kind: 'mission',
        },
      },
    });
  });

  it('compares equal identifiers', () => {
    const first = parseCampaignId(VALID_ID);
    const second = parseCampaignId(VALID_ID);

    if (!first.ok || !second.ok) {
      throw new Error('Invalid test fixture.');
    }

    expect(entityIdsEqual(first.value, second.value)).toBe(true);
  });

  it('distinguishes different identifiers', () => {
    const first = parseCampaignId(VALID_ID);
    const second = parseCampaignId(OTHER_ID);

    if (!first.ok || !second.ok) {
      throw new Error('Invalid test fixture.');
    }

    expect(entityIdsEqual(first.value, second.value)).toBe(false);
  });
});
