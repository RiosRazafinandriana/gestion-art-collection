import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AccountDeletionService } from './account-deletion.service';

@Injectable()
export class AccountDeletionPurgeService {
  private readonly logger = new Logger(AccountDeletionPurgeService.name);

  constructor(
    private readonly accountDeletionService: AccountDeletionService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM, {
    name: 'account-deletion-purge',
    timeZone: 'UTC',
    waitForCompletion: true,
  })
  async purgeDueAccounts(): Promise<void> {
    const summary = await this.accountDeletionService.purgeDueAccounts();

    if (summary.examined > 0) {
      this.logger.log(
        `Account deletion purge examined=${summary.examined} purged=${summary.purged} deferred=${summary.deferred} failed=${summary.failed}`,
      );
    }
  }
}
