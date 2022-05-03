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
import { OrderSalesController } from './order-sales.controller';
import { OrderSalesService } from './order-sales.service';
import { VatService } from './vat.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([BlHeaderRepository]),
    RunningModule,
    CustomersModule,
    InvoicesModule,
    WarehousesModule,
    UsersModule,
    OrderReturnsModule,
    ItemsModule,
  ],
  controllers: [OrderSalesController],
  providers: [OrderSalesService, VatService],
  exports: [OrderSalesService, VatService],
})
export class OrderSalesModule {}
