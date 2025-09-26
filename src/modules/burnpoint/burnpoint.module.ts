import { Module } from '@nestjs/common';
import { BurnpointService } from './burnpoint.service';
import { BurnpointController } from './burnpoint.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemPointRepository } from './repositories/item-point.repository';
import { ItemRepository } from '../items/repositories/item.repository';
import { CustomerRepository } from '../customers/repositories/customer.repository';
import { ExchangePointLogRepository } from './repositories/exchange-point-log.repository';
import { BlHeaderRepository } from '../bills/repositories/bl-header.repository';
import { DepositDetailRepository } from '../deposit/repositories/deposit-detail.repository';
import { DepositHeaderRepository } from '../deposit/repositories/deposit-header.repository';
import { ItemsModule } from '../items/items.module';
import { OrderSalesModule } from '../order-sales/order-sales.module';
import { BlDetailRepository } from '../bills/repositories/bl-detail.repository';

@Module({
  controllers: [BurnpointController],
  providers: [BurnpointService],
  imports: [
    TypeOrmModule.forFeature([
      ItemPointRepository,
      ItemRepository,
      CustomerRepository,
      ExchangePointLogRepository,
      DepositHeaderRepository,
      DepositDetailRepository,
      BlHeaderRepository,
      BlDetailRepository,
    ]),
    OrderSalesModule,
    ItemsModule,
  ],
})
export class BurnpointModule {}
