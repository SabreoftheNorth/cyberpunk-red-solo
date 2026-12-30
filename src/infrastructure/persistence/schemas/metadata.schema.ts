import { z } from 'zod';

import { timestampSchema } from './shared.schema';

export const metadataRecordSchema = z.strictObject({
  key: z.string().min(1).max(128),

  value: z.string(),

  updatedAt: timestampSchema,
});

export type MetadataRecord = z.infer<typeof metadataRecordSchema>;
