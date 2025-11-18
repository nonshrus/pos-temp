import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsModule } from '../products/products.module';
import { ItemPriceChangeHistory } from './entities';
import { PricesController } from './prices.controller';
import { PricesService } from './prices.service';
import { ItemSynPrice116Month } from './entities/item-syn-price-1-16-month.entity';
import { PriceOverlineLog } from './entities/price-overline-log.entity';
import { PriceOverlineLogType } from './entities/price_overline_log_type.entity';
import { PriceOverlineController } from './price-overline.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ItemPriceChangeHistory,
      ItemSynPrice116Month,
      PriceOverlineLog,
      PriceOverlineLogType,
    ]),
    ProductsModule,
  ],
  controllers: [PricesController, PriceOverlineController],
  providers: [PricesService],
})
export class PricesModule {}
