import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemTypesController } from './item-types.controller';
import { ItemTypesService } from './item-types.service';
import { ItemTypeRepository } from './repositories/item-type.repository';

@Module({
  imports: [TypeOrmModule.forFeature([ItemTypeRepository])],
  controllers: [ItemTypesController],
  providers: [ItemTypesService],
})
export class ItemTypesModule {}
