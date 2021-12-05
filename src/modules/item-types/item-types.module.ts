import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemGroupsModule } from '../item-groups/item-groups.module';
import { ItemsModule } from '../items/items.module';
import { ItemTypesController } from './item-types.controller';
import { ItemTypesService } from './item-types.service';
import { ItemTypeRepository } from './repositories/item-type.repository';

@Module({
  imports: [TypeOrmModule.forFeature([ItemTypeRepository]), ItemGroupsModule, ItemsModule],
  controllers: [ItemTypesController],
  providers: [ItemTypesService],
})
export class ItemTypesModule {}
