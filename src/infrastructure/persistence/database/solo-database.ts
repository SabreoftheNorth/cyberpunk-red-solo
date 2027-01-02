import { registerVersion12 } from '../migrations/version-12';
import type { StoredDraft } from '../schemas/preparation.schema';
import type { MissionPreparation } from '@application/preparation';
import type { MissionDraftId } from '@domain/narrative/mission-builder';
import type { BeatChart, BeatChartId } from '@domain/narrative/beat-charts';
import { registerVersion11 } from '../migrations/version-11';
import Dexie from 'dexie';
import { registerVersion10 } from '../migrations/version-10';
import type { StoredContentPack } from '../../content/persistent-content-packs';
import type { RollRecord, RollId } from '@application/gameplay/roll-history';
import { registerVersion9 } from '../migrations/version-9';

import type { Table } from 'dexie';

import type { Campaign } from '@domain/campaign';
import type { Chapter, ChapterId } from '@domain/narrative/chapters';
import type { Mission, MissionId } from '@domain/narrative/missions';
import type { Objective, ObjectiveId } from '@domain/narrative/objectives';
import type { Session, SessionId } from '@domain/narrative/sessions';
import type { Scene, SceneId } from '@domain/narrative/scenes';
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
import { registerVersion5 } from '../migrations/version-5';
import { registerVersion6 } from '../migrations/version-6';
import { registerVersion8 } from '../migrations/version-8';
import { registerVersion7 } from '../migrations/version-7';

import { DATABASE_NAME } from './database-config';

export class SoloDatabase extends Dexie {
  declare missionDrafts: Table<StoredDraft, MissionDraftId>;
  declare missionPreparations: Table<
    MissionPreparation,
    MissionPreparation['id']
  >;
  declare beatCharts: Table<BeatChart, BeatChartId>;
  declare contentPacks: Table<StoredContentPack, string>;
  declare rollHistory: Table<RollRecord, RollId>;
  declare metadata: Table<MetadataRecord, string>;

  declare campaignEvents: Table<CampaignEvent, CampaignEventId>;

  declare campaigns: Table<Campaign, CampaignId>;

  declare participants: Table<CampaignParticipant, ParticipantId>;
  declare chapters: Table<Chapter, ChapterId>;
  declare missions: Table<Mission, MissionId>;
  declare objectives: Table<Objective, ObjectiveId>;
  declare sessions: Table<Session, SessionId>;
  declare scenes: Table<Scene, SceneId>;

  constructor(name = DATABASE_NAME) {
    super(name);

    registerVersion1(this);
    registerVersion2(this);
    registerVersion3(this);
    registerVersion4(this);
    registerVersion5(this);
    registerVersion6(this);
    registerVersion7(this);
    registerVersion8(this);
    registerVersion9(this);
    registerVersion10(this);
    registerVersion11(this);
    registerVersion12(this);
  }
}
