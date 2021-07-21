import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemBarcodeEntity } from './entities/item-barcode.entity';
import { ItemUnitEntity } from './entities/item-unit.entity';
import { ItemEntity } from './entities/item.entity';
import { ItemsController } from './items.controller';
import { ItemsService } from './items.service';
import { ItemBarcodeService } from './services/item-barcode/item-barcode.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ItemEntity, ItemBarcodeEntity, ItemUnitEntity]),
  ],
  controllers: [ItemsController],
  providers: [ItemsService, ItemBarcodeService],
})
export class ItemsModule {}
