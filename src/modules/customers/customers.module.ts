import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigurationModule } from '../configuration/configuration.module';
import { CouponConfigEntity } from '../coupons/entities/coupon-config.entity';
import { CouponRateEntity } from '../coupons/entities/coupon-rate.entity';
import { PaymentsModule } from '../payments/payments.module';
import { PromotionsModule } from '../promotions/promotions.module';
import { CustomerCouponsService } from './customer-coupons.service';
import { CustomerScoresService } from './customer-scores.service';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';
import { CustomerCouponEntity } from './entities';
import { CustomerAgeRepository } from './repositories/customer-age.repository';
import { CustomerBranchRepository } from './repositories/customer-branch.repository';
import { CustomerGenderRepository } from './repositories/customer-gender.repository';
import { CustomerGroupRepository } from './repositories/customer-group.repository';
import { CustomerOccupationRepository } from './repositories/customer-occupation.repository';
import { CustomerReligionRepository } from './repositories/customer-religion.entity';
import { CustomerTitleRepository } from './repositories/customer-title.repository';
import { CustomerTypeRepository } from './repositories/customer-type.repository';
import { CustomerRepository } from './repositories/customer.repository';
import { MembersReferenceService } from './services/member-reference.service';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        return {
          baseURL: configService.get<string>('SALE_SERVICE_URL'),
        };
      },
    }),
    ConfigurationModule,
    TypeOrmModule.forFeature([
      CustomerRepository,
      CustomerBranchRepository,
      CustomerAgeRepository,
      CustomerGenderRepository,
      CustomerGroupRepository,
      CustomerOccupationRepository,
      CustomerReligionRepository,
      CustomerTitleRepository,
      CustomerTypeRepository,
      CustomerCouponEntity,
      CouponConfigEntity,
      CouponRateEntity,
    ]),
    PaymentsModule,
    PromotionsModule,
  ],
  controllers: [CustomersController],
  providers: [
    CustomersService,
    CustomerCouponsService,
    CustomerScoresService,
    MembersReferenceService,
  ],
  exports: [
    CustomersService,
    CustomerCouponsService,
    CustomerScoresService,
    MembersReferenceService,
  ],
})
export class CustomersModule {}
