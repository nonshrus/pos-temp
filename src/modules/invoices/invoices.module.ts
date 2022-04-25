import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlDetailRepository } from '../bills/repositories/bl-detail.repository';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { CustomersModule } from '../customers/customers.module';
import { ProductsModule } from '../products/products.module';
import { RunningOnlineRepository } from '../running/repositories/running-online.repository';
import { RunningModule } from '../running/running.module';
import { WarehousesModule } from '../warehouses/warehouses.module';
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
    ProductsModule,
    RunningModule,
    WarehousesModule,
    CustomersModule,
  ],
  controllers: [TaxInvoicesController],
  providers: [InvoicesService],
  exports: [InvoicesService],
})
export class InvoicesModule {}
