import { Module } from '@nestjs/common';
import { ItemMembersService } from './item-members.service';
import { ItemMembersController } from './item-members.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemMemberRepository } from './repositories/item-member.repository';

@Module({
  imports: [TypeOrmModule.forFeature([ItemMemberRepository])],
  providers: [ItemMembersService],
  controllers: [ItemMembersController],
  exports: [ItemMembersService],
})
export class ItemMembersModule {}
