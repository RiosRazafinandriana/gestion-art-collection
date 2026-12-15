import { Module } from '@nestjs/common';
import { TRANSACTIONAL_MAILER } from './mail.constants';
import { ResendTransactionalMailer } from './resend-transactional-mailer.service';

@Module({
  providers: [
    ResendTransactionalMailer,
    {
      provide: TRANSACTIONAL_MAILER,
      useExisting: ResendTransactionalMailer,
    },
  ],
  exports: [TRANSACTIONAL_MAILER],
})
export class MailModule {}
