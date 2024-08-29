import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsModule } from '../products/products.module';
import { ItemPriceChangeHistory } from './entities';
import { PricesController } from './prices.controller';
import { PricesService } from './prices.service';
import { ItemSynPrice116Month } from './entities/item-syn-price-1-16-month.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ItemPriceChangeHistory, ItemSynPrice116Month]),
    ProductsModule,
  ],
  controllers: [PricesController],
  providers: [PricesService],
})
export class PricesModule {}
