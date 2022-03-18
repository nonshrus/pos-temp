import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { CustomersModule } from '../customers/customers.module';
import { RunningModule } from '../running/running.module';
import { OrderSalesController } from './order-sales.controller';
import { OrderSalesService } from './order-sales.service';

@Module({
  imports: [TypeOrmModule.forFeature([BlHeaderRepository]), RunningModule, CustomersModule],
  controllers: [OrderSalesController],
  providers: [OrderSalesService],
})
export class OrderSalesModule {}
