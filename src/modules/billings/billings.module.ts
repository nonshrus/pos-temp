import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlDetailHistoryEntity } from '../order-sales/entities/bld-acc.entity';
import { BlHeaderHistoryEntity } from '../order-sales/entities/blh-acc.entity';
import { BillingController } from './billings.controller';
import { BillingsService } from './billings.service';

@Module({
  imports: [TypeOrmModule.forFeature([BlDetailHistoryEntity, BlHeaderHistoryEntity])],
  controllers: [BillingController],
  providers: [BillingsService],
})
export class BillingsModule {}
