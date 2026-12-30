import Dexie from 'dexie';

import type { Table } from 'dexie';

import type {
  CampaignEvent,
  CampaignEventId,
} from '@application/events/campaign-event';

import type { MetadataRecord } from '../schemas/metadata.schema';

import { registerVersion1 } from '../migrations/version-1';

import { DATABASE_NAME } from './database-config';

export class SoloDatabase extends Dexie {
  declare metadata: Table<MetadataRecord, string>;

  declare campaignEvents: Table<CampaignEvent, CampaignEventId>;

  constructor(name = DATABASE_NAME) {
    super(name);

    registerVersion1(this);
  }
}
