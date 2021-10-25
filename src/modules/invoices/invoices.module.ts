import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlDetailRepository } from '../bills/repositories/bl-detail.repository';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { RunningOnlineRepository } from '../running/repositories/running-online.repository';
import { RunningModule } from '../running/running.module';
import { InvoicesController } from './invoices.controller';
import { InvoicesService } from './invoices.service';
import { BiHeaderRepository } from './repositories/bi-detail.repository';
import { BiDetailRepository } from './repositories/bi-header.repository';
import { TaxInvoicesController } from './tax-invoices.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BlHeaderRepository,
      BlDetailRepository,
      BiHeaderRepository,
      BiDetailRepository,
      RunningOnlineRepository,
    ]),
    RunningModule,
  ],
  controllers: [InvoicesController, TaxInvoicesController],
  providers: [InvoicesService],
})
export class InvoicesModule {}
