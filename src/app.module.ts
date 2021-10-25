import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import configuration from './config/configuration';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ItemsModule } from './modules/items/items.module';
import { WarehousesModule } from './modules/warehouses/warehouses.module';
import { CustomersModule } from './modules/customers/customers.module';
import { BillsModule } from './modules/bills/bills.module';
import { AmountModule } from './modules/amount/amount.module';
import { TaxesModule } from './modules/taxes/taxes.module';
import { PromotionsModule } from './modules/promotions/promotions.module';
import { CashiersModule } from './modules/cashiers/cashiers.module';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { LocationsModule } from './modules/locations/locations.module';
import { ConfigurationModule } from './modules/configuration/configuration.module';
import { InvoicesModule } from './modules/invoices/invoices.module';
import { RunningModule } from './modules/running/running.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: [`.env.${process.env.NODE_ENV || 'local'}`, '.env'],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => {
        return config.get('databaseMypos');
      },
      inject: [ConfigService],
    }),
    ItemsModule,
    WarehousesModule,
    CustomersModule,
    BillsModule,
    TaxesModule,
    PromotionsModule,
    CashiersModule,
    AmountModule,
    UsersModule,
    AuthModule,
    LocationsModule,
    ConfigurationModule,
    InvoicesModule,
    RunningModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
