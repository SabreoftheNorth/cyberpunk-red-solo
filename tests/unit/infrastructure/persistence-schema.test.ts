import { describe, expect, it } from 'vitest';

import {
  entityIdSchema,
  timestampSchema,
  revisionSchema,
} from '@infrastructure/persistence/schemas/shared.schema';

import { campaignEventSchema } from '@infrastructure/persistence/schemas/campaign-event.schema';

import { metadataRecordSchema } from '@infrastructure/persistence/schemas/metadata.schema';

import { createEventFixture } from '../../fixtures/persistence-fixtures';

describe('Shared persistence schemas', () => {
  it('validates entity identifiers', () => {
    expect(
      entityIdSchema('campaign').safeParse(
        '550e8400-e29b-41d4-a716-446655440000',
      ).success,
    ).toBe(true);
  });

  it('rejects invalid identifiers', () => {
    expect(entityIdSchema('campaign').safeParse('invalid').success).toBe(false);
  });

  it('normalizes uppercase identifiers', () => {
    expect(
      entityIdSchema('campaign').parse('550E8400-E29B-41D4-A716-446655440000'),
    ).toBe('550e8400-e29b-41d4-a716-446655440000');
  });

  it('validates UTC timestamps', () => {
    expect(timestampSchema.safeParse('2026-01-01T00:00:00.000Z').success).toBe(
      true,
    );
  });

  it('rejects invalid timestamps', () => {
    expect(timestampSchema.safeParse('invalid').success).toBe(false);
  });

  it.each([
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER + 1,
  ])('rejects invalid revisions: %s', (value) => {
    expect(revisionSchema.safeParse(value).success).toBe(false);
  });

  it('accepts valid revisions', () => {
    expect(revisionSchema.safeParse(1).success).toBe(true);
  });
});

describe('Campaign event schema', () => {
  it('accepts valid campaign events', () => {
    const event = createEventFixture().createEvent();

    expect(campaignEventSchema.safeParse(event).success).toBe(true);
  });

  it.each([
    ['id', 'invalid'],
    ['campaignId', 'invalid'],
    ['operationId', 'invalid'],
    ['occurredAt', 'invalid'],
    ['type', 'invalid'],
    ['schemaVersion', 999],
    ['payload', { value: undefined }],
  ])('rejects invalid %s', (field, value) => {
    const event = createEventFixture().createEvent();

    expect(
      campaignEventSchema.safeParse({
        ...event,
        [String(field)]: value,
      }).success,
    ).toBe(false);
  });

  it('rejects unknown record properties', () => {
    const event = createEventFixture().createEvent();

    expect(
      campaignEventSchema.safeParse({
        ...event,
        unknown: true,
      }).success,
    ).toBe(false);
  });
});

describe('Metadata schema', () => {
  it('accepts valid metadata records', () => {
    expect(
      metadataRecordSchema.safeParse({
        key: 'example',
        value: 'value',
        updatedAt: '2026-01-01T00:00:00.000Z',
      }).success,
    ).toBe(true);
  });

  it('rejects empty metadata keys', () => {
    expect(
      metadataRecordSchema.safeParse({
        key: '',
        value: 'value',
        updatedAt: '2026-01-01T00:00:00.000Z',
      }).success,
    ).toBe(false);
  });
});
