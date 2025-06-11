import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemUnitEntity } from '../items/entities/item-unit.entity';
import { ItemBarcodeRepository } from '../items/repositories/item-barcode.repository';
import { ItemDiscountRepository } from '../items/repositories/item-discount.repository';
import { ItemExchangeRepository } from '../items/repositories/item-exchange.repository';
import { ItemFreebiesEntityRepository } from '../items/repositories/item-freebies.repository';
import { ItemLineDiscountRepository } from '../items/repositories/item-line-discount.repository';
import { ItemSetRepository } from '../items/repositories/item-set.repository';
import { ItemRepository } from '../items/repositories/item.repository';
import { UnitRepository } from '../items/repositories/unit.repository';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { ItemCnsupEntity } from '../items/entities/item-cnsup.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ItemBarcodeRepository,
      ItemUnitEntity,
      ItemCnsupEntity,
      ItemRepository,
      ItemDiscountRepository,
      ItemLineDiscountRepository,
      ItemSetRepository,
      ItemExchangeRepository,
      UnitRepository,
      ItemFreebiesEntityRepository,
    ]),
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
