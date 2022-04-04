import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsModule } from '../products/products.module';
import { ItemPriceChangeHistory } from './entities';
import { PricesController } from './prices.controller';
import { PricesService } from './prices.service';

@Module({
  imports: [TypeOrmModule.forFeature([ItemPriceChangeHistory]), ProductsModule],
  controllers: [PricesController],
  providers: [PricesService],
})
export class PricesModule {}
