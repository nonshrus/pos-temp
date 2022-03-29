import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemPriceChangeHistory } from './entities';
import { PricesController } from './prices.controller';
import { PricesService } from './prices.service';

@Module({
  imports: [TypeOrmModule.forFeature([ItemPriceChangeHistory])],
  controllers: [PricesController],
  providers: [PricesService],
})
export class PricesModule {}
