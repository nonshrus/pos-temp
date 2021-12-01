import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemUnitEntity } from './entities/item-unit.entity';
import { ItemsController } from './items.controller';
import { ItemsService } from './items.service';
import { ItemBarcodeRepository } from './repositories/item-barcode.repository';
import { ItemDiscountRepository } from './repositories/item-discount.repository';
import { ItemLineDiscountRepository } from './repositories/item-line-discount.repository';
import { ItemExchangeRepository } from './repositories/item-exchange.repository';
import { ItemSetRepository } from './repositories/item-set.repository';
import { ItemRepository } from './repositories/item.repository';
import { UnitRepository } from './repositories/unit.repository';
import { ItemTypeRepository } from './repositories/item-type.repository';
import { ItemTypeEntity } from './entities/item-type.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ItemBarcodeRepository,
      ItemUnitEntity,
      ItemTypeEntity,
      ItemRepository,
      ItemDiscountRepository,
      ItemLineDiscountRepository,
      ItemSetRepository,
      ItemTypeRepository,
      ItemExchangeRepository,
      UnitRepository,
    ]),
  ],
  controllers: [ItemsController],
  providers: [ItemsService],
  exports: [ItemsService],
})
export class ItemsModule {}
