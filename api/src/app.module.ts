import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { AccountDeletionModule } from './account-deletion/account-deletion.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { ClientProductsInstancesModule } from './client-products-instances/client-products-instances.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
    }),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60_000,
        limit: 100,
      },
    ]),
    ScheduleModule.forRoot(),
    AuthModule,
    ClientProductsInstancesModule,
    AccountDeletionModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
