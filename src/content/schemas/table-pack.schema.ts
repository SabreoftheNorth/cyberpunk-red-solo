import { z } from 'zod';
import { validateTable } from '@domain/tables/index';
const id = z.string().regex(/^[a-z0-9][a-z0-9._-]{0,127}$/);
const version = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
const table = z
  .strictObject({
    id,
    version,
    title: z.string().min(1).max(200),
    category: z.string().min(1).max(200),
    source: z.string().min(1).max(1000),
    expression: z.strictObject({
      count: z.number().int().min(1).max(100),
      sides: z.union([z.literal(6), z.literal(10), z.literal(100)]),
      modifier: z.number().int(),
    }),
    entries: z
      .array(
        z.strictObject({
          id,
          min: z.number().int(),
          max: z.number().int(),
          text: z.string().min(1).max(10000),
        }),
      )
      .min(1)
      .max(9901),
  })
  .transform((value, ctx) => {
    const result = validateTable(value);
    if (!result.ok) {
      ctx.addIssue({ code: 'custom', message: result.error.message });
      return z.NEVER;
    }
    return result.value;
  });
export const tablePackSchema = z.strictObject({
  schemaVersion: z.literal(1),
  id,
  version,
  title: z.string().trim().min(1).max(200),
  classification: z.enum(['official', 'custom', 'homebrew']),
  tables: z.array(table).min(1).max(1000),
});
