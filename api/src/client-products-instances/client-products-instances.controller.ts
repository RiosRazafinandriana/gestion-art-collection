import { Body, Controller, Post } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { ClientsProductsInstancesService } from './client-products-instances.service';
import { SupabaseWebhookDto } from './dto/supabase-instance-webhook.dto';

@Public()
@Controller('instances-product')
export class ClientsProductsInstancesController {
  constructor(
    private readonly clientsProductsInstancesService: ClientsProductsInstancesService,
  ) {}

  @Post('webhook')
  createClientsProductsInstances(@Body() payload: SupabaseWebhookDto) {
    console.log(payload)
    return this.clientsProductsInstancesService.processWebhook(payload);
  }
}
