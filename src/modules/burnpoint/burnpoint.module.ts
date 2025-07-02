import { Module } from '@nestjs/common';
import { BurnpointService } from './burnpoint.service';
import { BurnpointController } from './burnpoint.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemPointRepository } from './repositories/item-point.repository';
import { ItemRepository } from '../items/repositories/item.repository';
import { CustomerRepository } from '../customers/repositories/customer.repository';
import { ExchangePointLogRepository } from './repositories/exchange-point-log.repository';

@Module({
  controllers: [BurnpointController],
  providers: [BurnpointService],
  imports: [
    TypeOrmModule.forFeature([
      ItemPointRepository,
      ItemRepository,
      CustomerRepository,
      ExchangePointLogRepository,
    ]),
  ],
})
export class BurnpointModule {}
