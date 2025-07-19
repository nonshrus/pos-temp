import { Module } from '@nestjs/common';
import { WholesaleService } from './whole-sale.service';
import { WholesaleController } from './whole-sale.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WholesaleRepository } from './repositories/whole-sale.repository';
import { UnitRepository } from '../items/repositories/unit.repository';
import { ItemBarcodeRepository } from '../items/repositories/item-barcode.repository';
import { WarehouseRepository } from '../warehouses/repositories/warehouse.repository';
import { ItemUnitRepository } from '../items/repositories/item-unit.repository';
import { ItemRepository } from '../items/repositories/item.repository';

@Module({
  controllers: [WholesaleController],
  providers: [WholesaleService],
  imports: [
    TypeOrmModule.forFeature([
      WholesaleRepository,
      UnitRepository,
      ItemBarcodeRepository,
      WarehouseRepository,
      ItemUnitRepository,
      ItemRepository,
    ]),
  ],
  exports: [WholesaleService],
})
export class WholesaleModule {}
