import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemBarcodeEntity } from './entities/item-barcode.entity';
import { ItemUnitEntity } from './entities/item-unit.entity';
import { ItemEntity } from './entities/item.entity';
import { ItemsController } from './items.controller';
import { ItemsService } from './items.service';
import { ItemDiscountRepository } from './repositories/item-discount.repository';
import { ItemExchangeRepository } from './repositories/item-exchange.repository';
import { ItemSetRepository } from './repositories/item-set.repository';
import { ItemRepository } from './repositories/item.repository';
import { UnitRepository } from './repositories/unit.repository';
import { ItemBarcodeService } from './services/item-barcode/item-barcode.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ItemEntity,
      ItemBarcodeEntity,
      ItemUnitEntity,
      ItemRepository,
      ItemDiscountRepository,
      ItemSetRepository,
      ItemExchangeRepository,
      UnitRepository,
    ]),
  ],
  controllers: [ItemsController],
  providers: [ItemsService, ItemBarcodeService],
  exports: [ItemsService],
})
export class ItemsModule {}
