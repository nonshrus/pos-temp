import { Module } from '@nestjs/common';
import { ItemFreeService } from './item-free.service';
import { ItemFreeController } from './item-free.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemFreeBranchRepository } from './repositories/item-free-branch.repository';
import { ItemFreeRepository } from './repositories/item-free.repository';

@Module({
  imports: [TypeOrmModule.forFeature([ItemFreeRepository, ItemFreeBranchRepository])],
  controllers: [ItemFreeController],
  providers: [ItemFreeService],
})
export class ItemFreeModule {}
