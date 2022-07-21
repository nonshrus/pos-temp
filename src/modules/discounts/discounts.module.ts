import { Module } from '@nestjs/common';
import { CustomerCouponsService } from '../customers/customer-coupons.service';
import { CustomersModule } from '../customers/customers.module';
import { DiscountsController } from './discounts.controller';
import { DiscountsService } from './discounts.service';

@Module({
  imports: [CustomersModule],
  controllers: [DiscountsController],
  providers: [DiscountsService],
})
export class DiscountsModule {}
