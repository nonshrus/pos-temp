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
import { RunningModule } from '../running/running.module';
import { RunningOnlineRepository } from '../running/repositories/running-online.repository';
import { RunningService } from '../running/running.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BlHeaderRepository,
      BlDetailRepository,
      RtHeaderRepository,
      RtDetailRepository,
      RtReasonRepository,
      RunningOnlineRepository
    ]),
    ItemsModule,
    RunningModule,
  ],
  controllers: [BillsController, OrderReturnsController],
  providers: [BillsService, OrderReturnsService],
  exports: [BillsService],
})
export class BillsModule {}
