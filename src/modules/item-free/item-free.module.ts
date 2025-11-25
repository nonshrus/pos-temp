import { Module } from '@nestjs/common';
import { ItemFreeService } from './services/item-free.service';
import { ItemFreeController } from './controllers/item-free.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemFreeBranchRepository } from './repositories/item-free-branch.repository';
import { ItemFreeRepository } from './repositories/item-free.repository';
import { ItemPremiumController } from './controllers/item-premium.controller';
import { ItemPremium } from './entities/item-premium.entity';
import { ItemPremiumService } from './services/item-premium.service';
import { ItemPremiumRate } from './entities/item-premium-rate.entity';
import { WarehousesService } from '../warehouses/warehouses.service';
import { WarehouseEntity } from '../warehouses/entities/warehouse.entity';
import { ItemEntity } from '../items/entities/item.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ItemFreeRepository,
      ItemFreeBranchRepository,
      ItemPremium,
      ItemPremiumRate,
      WarehouseEntity,
      ItemEntity,
    ]),
  ],
  controllers: [ItemFreeController, ItemPremiumController],
  providers: [ItemFreeService, ItemPremiumService, WarehousesService],
})
export class ItemFreeModule {}
