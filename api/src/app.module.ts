import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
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
    AuthModule,
    ClientProductsInstancesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
