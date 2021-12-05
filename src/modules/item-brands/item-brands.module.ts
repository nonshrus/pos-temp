import { Module } from '@nestjs/common';
import { ItemsModule } from '../items/items.module';
import { ItemBrandsController } from './item-brands.controller';
import { ItemBrandsService } from './item-brands.service';

@Module({
  imports: [ItemsModule],
  controllers: [ItemBrandsController],
  providers: [ItemBrandsService],
})
export class ItemBrandsModule {}
