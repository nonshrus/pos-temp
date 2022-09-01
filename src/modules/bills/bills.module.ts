import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemsModule } from '../items/items.module';
import { BillsController } from './bills.controller';
import { BillsService } from './bills.service';
import { BlDetailRepository } from './repositories/bl-detail.repository';
import { BlHeaderRepository } from './repositories/bl-header.repository';
import { RtDetailRepository } from '../order-returns/repositories/rt-detail.repository';
import { RtHeaderRepository } from '../order-returns/repositories/rt-header.repository';
import { RtReasonRepository } from '../order-returns/repositories/rt-reason.repository';
import { RunningModule } from '../running/running.module';
import { RunningOnlineRepository } from '../running/repositories/running-online.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BlHeaderRepository,
      BlDetailRepository,
      RtHeaderRepository,
      RtDetailRepository,
      RtReasonRepository,
      RunningOnlineRepository,
    ]),
    ItemsModule,
    RunningModule,
  ],
  controllers: [BillsController],
  providers: [BillsService],
  exports: [BillsService],
})
export class BillsModule { }
