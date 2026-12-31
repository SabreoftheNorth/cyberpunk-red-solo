import type { RollId } from './roll-history';
import type { CampaignId } from '@domain/shared';
import type { DiceService } from '@application/dice/dice-service';
import type { CheckService } from '@application/checks/check-service';
import type { ClosedQuestionService } from '@application/oracle/closed-question-service';
import type { ClockPort } from '@application/ports/clock.port';
import type { IdGeneratorPort } from '@application/ports/id-generator.port';
import type {
  RollHistoryRepository,
  RollPayload,
  RollRecord,
} from './roll-history';
import { applicationSuccess } from '@application/shared/application-result';
import type { ApplicationResult } from '@application/shared/application-result';
export class GameplayService {
  constructor(
    readonly dice: DiceService,
    readonly checks: CheckService,
    readonly oracle: ClosedQuestionService,
    private readonly history: RollHistoryRepository,
    private readonly clock: ClockPort,
    private readonly ids: IdGeneratorPort,
  ) {}
  interpret(
    id: RollId,
    campaignId: CampaignId | null,
    text: string,
    expectedText = '',
  ) {
    return this.history.interpret(id, campaignId, text, expectedText);
  }
  prepare(payload: RollPayload, campaignId: CampaignId | null): RollRecord {
    return {
      ...structuredClone(payload),
      id: this.ids.generate('roll'),
      schemaVersion: 1,
      occurredAt: this.clock.now(),
      campaignId,
    };
  }
  async save(record: RollRecord): Promise<ApplicationResult<RollRecord>> {
    const saved = await this.history.append(record);
    return saved.ok ? applicationSuccess(record) : saved;
  }
  record(payload: RollPayload, campaignId: CampaignId | null) {
    return this.save(this.prepare(payload, campaignId));
  }
  list(campaignId: CampaignId | null) {
    return this.history.list(campaignId);
  }
}
