import type { CampaignRepositoryPort } from '@application/ports/campaign-repository.port';
import type { CampaignEventRepositoryPort } from '@application/ports/campaign-event-repository.port';
import type { TransactionPort } from '@application/ports/transaction.port';
import type { ClockPort } from '@application/ports/clock.port';
import type { IdGeneratorPort } from '@application/ports/id-generator.port';
import type { CampaignEventFactory } from '@application/events/campaign-event-factory';

export interface CampaignCommandDependencies {
  readonly campaigns: CampaignRepositoryPort;
  readonly campaignEvents: CampaignEventRepositoryPort;
  readonly transaction: TransactionPort;
  readonly clock: ClockPort;
  readonly ids: IdGeneratorPort;
  readonly eventFactory: CampaignEventFactory;
}
