import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlDetailRepository } from '../bills/repositories/bl-detail.repository';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { RtDetailRepository } from '../order-returns/repositories/rt-detail.repository';
import { RtHeaderRepository } from '../order-returns/repositories/rt-header.repository';
import { RtReasonRepository } from '../order-returns/repositories/rt-reason.repository';
import { RunningOnlineRepository } from '../running/repositories/running-online.repository';
import { TrainingController } from './training.controller';
import { TrainingService } from './training.service';

@Module({
  imports: [TypeOrmModule.forFeature([
    BlHeaderRepository,
    BlDetailRepository,
    RtHeaderRepository,
    RtDetailRepository,
    RtReasonRepository,
    // RunningOnlineRepository,
  ])],
  controllers: [TrainingController],
  providers: [TrainingService],
  exports: [TrainingService],
})
export class TrainingModule { }
