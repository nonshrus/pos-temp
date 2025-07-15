import { Module } from '@nestjs/common';
import { DepositService } from './deposit.service';
import { DepositController } from './deposit.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DepositHeaderRepository } from './repositories/deposit-header.repository';
import { DepositDetailRepository } from './repositories/deposit-detail.repository';
import { CustomerRepository } from '../customers/repositories/customer.repository';
import { OrderSalesService } from '../order-sales/order-sales.service';
import { OrderSalesModule } from '../order-sales/order-sales.module';
import { ItemsModule } from '../items/items.module';

@Module({
  controllers: [DepositController],
  providers: [DepositService],
  imports: [
    TypeOrmModule.forFeature([
      DepositHeaderRepository,
      DepositDetailRepository,
      CustomerRepository,
    ]),
    OrderSalesModule,
    ItemsModule,
  ],
})
export class DepositModule {}
