import { Module } from '@nestjs/common';
import { SupabaseModule } from '../config/supabase.module';
import { UsersModule } from '../users/users.module';
import { ClientsProductsInstancesController } from './client-products-instances.controller';
import { ClientProductInstanceImagesStorage } from './client-product-instance-images.storage';
import { ClientsProductsInstancesRepository } from './client-products-instances.repository';
import { ClientsProductsInstancesService } from './client-products-instances.service';
import { WebhookSecretGuard } from './guards/webhook-secret.guard';

@Module({
  imports: [SupabaseModule, UsersModule],
  controllers: [ClientsProductsInstancesController],
  providers: [
    ClientProductInstanceImagesStorage,
    ClientsProductsInstancesRepository,
    ClientsProductsInstancesService,
    WebhookSecretGuard,
  ],
  exports: [ClientProductInstanceImagesStorage],
})
export class ClientProductsInstancesModule {}
