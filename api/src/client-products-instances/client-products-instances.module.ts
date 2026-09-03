import { Module } from '@nestjs/common';
import { SupabaseModule } from '../config/supabase.module';
import { UsersModule } from '../users/users.module';
import { ClientsProductsInstancesController } from './client-products-instances.controller';
import { ClientsProductsInstancesRepository } from './client-products-instances.repository';
import { ClientsProductsInstancesService } from './client-products-instances.service';
import { WebhookSecretGuard } from './guards/webhook-secret.guard';

@Module({
  imports: [SupabaseModule, UsersModule],
  controllers: [ClientsProductsInstancesController],
  providers: [
    ClientsProductsInstancesRepository,
    ClientsProductsInstancesService,
    WebhookSecretGuard,
  ],
})
export class ClientProductsInstancesModule {}
