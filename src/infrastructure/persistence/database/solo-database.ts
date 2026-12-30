import Dexie from 'dexie';

import type { Table } from 'dexie';

import type { Campaign } from '@domain/campaign';
import type { Chapter, ChapterId } from '@domain/narrative/chapters';
import type {
  CampaignParticipant,
  ParticipantId,
} from '@domain/campaign/participants';
import type { CampaignId } from '@domain/shared';

import type {
  CampaignEvent,
  CampaignEventId,
} from '@application/events/campaign-event';

import type { MetadataRecord } from '../schemas/metadata.schema';

import { registerVersion1 } from '../migrations/version-1';
import { registerVersion2 } from '../migrations/version-2';
import { registerVersion3 } from '../migrations/version-3';
import { registerVersion4 } from '../migrations/version-4';

import { DATABASE_NAME } from './database-config';

export class SoloDatabase extends Dexie {
  declare metadata: Table<MetadataRecord, string>;

  declare campaignEvents: Table<CampaignEvent, CampaignEventId>;

  declare campaigns: Table<Campaign, CampaignId>;

  declare participants: Table<CampaignParticipant, ParticipantId>;
  declare chapters: Table<Chapter, ChapterId>;

  constructor(name = DATABASE_NAME) {
    super(name);

    registerVersion1(this);
    registerVersion2(this);
    registerVersion3(this);
    registerVersion4(this);
  }
}
