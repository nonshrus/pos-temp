import { Module } from '@nestjs/common';
import { CustomersModule } from '../customers/customers.module';
import { DiscountsController } from './discounts.controller';
import { DiscountsService } from './discounts.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DiscountOtpRepository } from './repositories/discount-otp.repository';
import { NotifyService } from '../notify/notify.service';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [CustomersModule, TypeOrmModule.forFeature([DiscountOtpRepository]), HttpModule],
  controllers: [DiscountsController],
  providers: [DiscountsService, NotifyService],
})
export class DiscountsModule {}
