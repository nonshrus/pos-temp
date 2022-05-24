import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { CustomersModule } from '../customers/customers.module';
import { InvoicesModule } from '../invoices/invoices.module';
import { ItemsModule } from '../items/items.module';
import { OrderReturnsModule } from '../order-returns/order-returns.module';
import { RunningModule } from '../running/running.module';
import { UsersModule } from '../users/users.module';
import { WarehousesModule } from '../warehouses/warehouses.module';
import { BlHeaderHistoryEntity } from './entities/blh-acc.entity';
import { OrderSalesHistoryService } from './order-sales-history.service';
import { OrderSalesController } from './order-sales.controller';
import { OrderSalesService } from './order-sales.service';
import { CustomerScoresService } from './customer-scores.service';
import { VatService } from './vat.service';
import { PaymentsService } from './payments.service';
import { DiscountBillsService } from './discount-bills.service';
import { ConfigurationModule } from '../configuration/configuration.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([BlHeaderRepository, BlHeaderHistoryEntity]),
    RunningModule,
    CustomersModule,
    InvoicesModule,
    WarehousesModule,
    UsersModule,
    OrderReturnsModule,
    ItemsModule,
    ConfigurationModule,
  ],
  controllers: [OrderSalesController],
  providers: [
    OrderSalesService,
    VatService,
    OrderSalesHistoryService,
    CustomerScoresService,
    PaymentsService,
    DiscountBillsService,
  ],
  exports: [OrderSalesService, VatService],
})
export class OrderSalesModule {}
