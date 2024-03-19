import { Module } from '@nestjs/common';
import { CustomersModule } from '../customers/customers.module';
import { DiscountsController } from './discounts.controller';
import { DiscountsService } from './discounts.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DiscountOtpRepository } from './repositories/discount-otp.repository';

@Module({
  imports: [CustomersModule, TypeOrmModule.forFeature([DiscountOtpRepository])],
  controllers: [DiscountsController],
  providers: [DiscountsService],
})
export class DiscountsModule {}
