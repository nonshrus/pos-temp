import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemsModule } from '../items/items.module';
import { BillsController } from './bills.controller';
import { BillsService } from './bills.service';
import { BlDetailRepository } from './repositories/bl-detail.repository';
import { BlHeaderRepository } from './repositories/bl-header.repository';
import { RtDetailRepository } from './repositories/rt-detail.repository';
import { RtHeaderRepository } from './repositories/rt-header.repository';
import { OrderReturnsController } from './order-returns.controller';
import { OrderReturnsService } from './order-returns.service';
import { RtReasonRepository } from './repositories/rt-reason.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BlHeaderRepository,
      BlDetailRepository,
      RtHeaderRepository,
      RtDetailRepository,
      RtReasonRepository,
    ]),
    ItemsModule,
  ],
  controllers: [BillsController, OrderReturnsController],
  providers: [BillsService, OrderReturnsService],
  exports: [BillsService],
})
export class BillsModule {}
