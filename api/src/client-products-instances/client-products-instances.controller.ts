import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { ClientsProductsInstancesService } from './client-products-instances.service';
import { SupabaseWebhookDto } from './dto/supabase-instance-webhook.dto';
import { WebhookSecretGuard } from './guards/webhook-secret.guard';

@Controller('instances-product')
export class ClientsProductsInstancesController {
  constructor(
    private readonly clientsProductsInstancesService: ClientsProductsInstancesService,
  ) {}

  @Public()
  @UseGuards(WebhookSecretGuard)
  @Post('webhook')
  createClientsProductsInstances(@Body() payload: SupabaseWebhookDto) {
    console.dir(payload, { depth: null });
    return this.clientsProductsInstancesService.processWebhook(payload);
  }
}
