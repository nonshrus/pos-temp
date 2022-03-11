import { Module } from '@nestjs/common';
import { OrderSalesController } from './order-sales.controller';
import { OrderSalesService } from './order-sales.service';

@Module({
  controllers: [OrderSalesController],
  providers: [OrderSalesService]
})
export class OrderSalesModule {}
