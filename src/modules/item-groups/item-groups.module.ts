import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemsModule } from '../items/items.module';
import { ItemGroupsController } from './item-groups.controller';
import { ItemGroupsService } from './item-groups.service';
import { ItemGroupRepository } from './repositories/item-group.repository';

@Module({
  imports: [TypeOrmModule.forFeature([ItemGroupRepository]), ItemsModule],
  controllers: [ItemGroupsController],
  providers: [ItemGroupsService],
  exports: [ItemGroupsService],
})
export class ItemGroupsModule {}
