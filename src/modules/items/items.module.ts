import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemBarcodeEntity } from './entities/item-barcode.entity';
import { ItemUnitEntity } from './entities/item-unit.entity';
import { ItemEntity } from './entities/item.entity';
import { ItemsController } from './items.controller';
import { ItemsService } from './items.service';
import { ItemRepository } from './repositories/item.repository';
import { ItemBarcodeService } from './services/item-barcode/item-barcode.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ItemEntity,
      ItemBarcodeEntity,
      ItemUnitEntity,
      ItemRepository,
    ]),
  ],
  controllers: [ItemsController],
  providers: [ItemsService, ItemBarcodeService],
  exports: [ItemsService],
})
export class ItemsModule {}
