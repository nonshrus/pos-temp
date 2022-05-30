import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlDetailRepository } from '../bills/repositories/bl-detail.repository';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { RtDetailRepository } from './repositories/rt-detail.repository';
import { RtHeaderRepository } from './repositories/rt-header.repository';
import { RtReasonRepository } from './repositories/rt-reason.repository';
import { RunningOnlineRepository } from '../running/repositories/running-online.repository';
import { OrderReturnsController } from './order-returns.controller';
import { OrderReturnsService } from './order-returns.service';
import { ProductsModule } from '../products/products.module';
import { CustomersModule } from '../customers/customers.module';
import { RunningModule } from '../running/running.module';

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
    ProductsModule,
    CustomersModule,
    RunningModule,
  ],
  controllers: [OrderReturnsController],
  providers: [OrderReturnsService],
  exports: [OrderReturnsService],
})
export class OrderReturnsModule {}
