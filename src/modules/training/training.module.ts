import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlDetailRepository } from '../bills/repositories/bl-detail.repository';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { BiHeaderRepository } from '../invoices/repositories/bi-detail.repository';
import { BiDetailRepository } from '../invoices/repositories/bi-header.repository';
import { RtDetailRepository } from '../order-returns/repositories/rt-detail.repository';
import { RtHeaderRepository } from '../order-returns/repositories/rt-header.repository';
import { RtReasonRepository } from '../order-returns/repositories/rt-reason.repository';
import { TrainingController } from './training.controller';
import { TrainingService } from './training.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BlHeaderRepository,
      BlDetailRepository,
      RtHeaderRepository,
      RtDetailRepository,
      RtReasonRepository,
      BiHeaderRepository,
      BiDetailRepository,
    ]),
  ],
  controllers: [TrainingController],
  providers: [TrainingService],
  exports: [TrainingService],
})
export class TrainingModule {}
